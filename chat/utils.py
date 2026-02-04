import os
from langchain_huggingface import HuggingFaceEmbeddings, HuggingFaceEndpoint, ChatHuggingFace
from langchain_community.vectorstores import Chroma
from langchain_community.document_loaders import PyPDFLoader
from langchain_text_splitters import RecursiveCharacterTextSplitter
from langchain.chains import RetrievalQA
from langchain_community.utilities import SQLDatabase
from langchain_community.agent_toolkits import create_sql_agent, SQLDatabaseToolkit
from django.conf import settings
from .models import DatabaseConnection

# Initialize LLM using Hugging Face (Qwen3-Next-80B)
llm_endpoint = HuggingFaceEndpoint(
    repo_id="Qwen/Qwen3-Next-80B-A3B-Instruct",
    max_new_tokens=512,
    temperature=0.1,
    huggingfacehub_api_token=os.getenv("HUGGINGFACEHUB_API_TOKEN")
)
llm = ChatHuggingFace(llm=llm_endpoint)

# Initialize Embeddings (Local - Free)
embeddings = HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")

CHROMA_DB_DIR = os.path.join(settings.BASE_DIR, "chroma_db")

# --- PROMPT ENCHANCEMENT ---
# Using plain text instructions to avoid bracket parsing issues in LangChain
# The AI knows these formats, we just need to remind it to use them.
REFINED_PREFIX = """You are a high-end data analyst. 
When summarizing data or explaining structures, ALWAYS check if a chart or diagram would be helpful.

FORMATTING RULES:
- For bar/line/pie/area charts, you MUST use a 'json' code block with fields: 'chart_type', 'title', and 'data'.
- The 'data' field must be a list of objects with 'name' and 'value'.
- For process/flow/schema diagrams, you MUST use a 'mermaid' graph code block.
- Always use bold text for emphasis and standard markdown tables for tabular data.
"""

# --- SQL Database Logic ---
def get_sql_answer(db_id, question, history=[]):
    """
    Connect to a database and answer a natural language question using a powerful SQL Agent with context.
    """
    try:
        db_conn = DatabaseConnection.objects.get(id=db_id)
        db = SQLDatabase.from_uri(db_conn.connection_string)
        
        # Format history for the agent
        history_str = ""
        if history:
            history_str = "PREVIOUS CONVERSATION CONTEXT:\n"
            for m in history:
                role = "User" if m['role'] == 'user' else "Assistant"
                history_str += f"{role}: {m['content']}\n"
            history_str += "\nCURRENT TASK:\n"

        # Create a toolkit and agent
        toolkit = SQLDatabaseToolkit(db=db, llm=llm)
        agent_executor = create_sql_agent(  
            llm=llm,
            toolkit=toolkit,
            verbose=False,
            handle_parsing_errors=True,
            max_iterations=10,
            prefix=REFINED_PREFIX 
        )
        
        response = agent_executor.invoke({"input": f"{history_str}{question}"})
        return response["output"]
    except Exception as e:
        if "429" in str(e) or "quota" in str(e).lower():
            return "⚠️ **Gemini API Quota Exceeded**: You are using the Free Tier, which has strict limits. Please wait until your quota resets."
        return f"Error connecting to database or querying: {str(e)}"

# --- Document (ChromaDB) Logic ---
def process_document(file_path, doc_id):
    """
    Load PDF, split into chunks, and add to vector store with source isolation (doc_id).
    """
    loader = PyPDFLoader(file_path)
    documents = loader.load()
    
    # Inject isolation metadata
    for doc in documents:
        doc.metadata["doc_id"] = str(doc_id)
    
    text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=100)
    texts = text_splitter.split_documents(documents)
    
    vectorstore = Chroma.from_documents(
        documents=texts, 
        embedding=embeddings, 
        persist_directory=CHROMA_DB_DIR
    )
    return vectorstore

def get_document_answer(question, doc_id, history=[]):
    """
    Retrieve relevant context from ChromaDB for a specific doc_id and answer with conversational memory.
    """
    try:
        vectorstore = Chroma(
            persist_directory=CHROMA_DB_DIR, 
            embedding_function=embeddings
        )
        
        # Convert history format for LangChain (ChatHistory)
        chat_history = []
        if history:
            for m in history:
                chat_history.append((m['role'], m['content']))
        
        from langchain.chains import ConversationalRetrievalChain
        
        # STRICT ISOLATION: Filter by the current doc_id
        search_kwargs = {"filter": {"doc_id": str(doc_id)}}
        
        qa_chain = ConversationalRetrievalChain.from_llm(
            llm=llm,
            retriever=vectorstore.as_retriever(search_kwargs=search_kwargs),
            verbose=False
        )
        
        # Add the refined prefix instructions to the question
        instructional_question = f"{REFINED_PREFIX}\n\nQuestion: {question}"
        
        response = qa_chain.invoke({
            "question": instructional_question, 
            "chat_history": chat_history
        })
        return response["answer"]
    except Exception as e:
        return f"Error querying document: {str(e)}"
