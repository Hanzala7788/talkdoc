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
def get_sql_answer(db_id, question):
    """
    Connect to a database and answer a natural language question using a powerful SQL Agent.
    """
    try:
        db_conn = DatabaseConnection.objects.get(id=db_id)
        db = SQLDatabase.from_uri(db_conn.connection_string)
        
        # Create a toolkit and agent
        toolkit = SQLDatabaseToolkit(db=db, llm=llm)
        agent_executor = create_sql_agent(  
            llm=llm,
            toolkit=toolkit,
            verbose=False,
            handle_parsing_errors=True,
            max_iterations=10,
            prefix=REFINED_PREFIX # Use prefix to safely inject instructions
        )
        
        response = agent_executor.invoke({"input": question})
        return response["output"]
    except Exception as e:
        if "429" in str(e) or "quota" in str(e).lower():
            return "⚠️ **Gemini API Quota Exceeded**: You are using the Free Tier, which has strict limits. Please wait until your quota resets."
        return f"Error connecting to database or querying: {str(e)}"

# --- Document (ChromaDB) Logic ---
def process_document(file_path):
    """
    Load PDF, split into chunks, and add to vector store.
    """
    loader = PyPDFLoader(file_path)
    documents = loader.load()
    
    text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=100)
    texts = text_splitter.split_documents(documents)
    
    vectorstore = Chroma.from_documents(
        documents=texts, 
        embedding=embeddings, 
        persist_directory=CHROMA_DB_DIR
    )
    return vectorstore

def get_document_answer(question):
    """
    Retrieve relevant context from ChromaDB and answer the question.
    """
    try:
        vectorstore = Chroma(
            persist_directory=CHROMA_DB_DIR, 
            embedding_function=embeddings
        )
        
        full_prompt = f"""Use the following pieces of context to answer the question at the end. 
        If you don't know the answer, just say that you don't know, don't try to make up an answer.
        
        {REFINED_PREFIX}
        
        Question: {{query}}
        """
        
        qa_chain = RetrievalQA.from_chain_type(
            llm=llm,
            chain_type="stuff",
            retriever=vectorstore.as_retriever()
        )
        
        response = qa_chain.invoke({"query": question})
        return response["result"]
    except Exception as e:
        return f"Error querying document: {str(e)}"
