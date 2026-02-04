# TalkDoc - Chat with Your Documents

This is a Django REST Framework API that allows you to upload PDF documents and ask questions about them using Retrieval Augmented Generation (RAG).

## Features
- **Document Upload**: Upload PDF files which are automatically indexed.
- **RAG-based Chat**: Ask questions and get answers based on the content of your uploaded documents.
- **Vector Storage**: Uses ChromaDB for efficient document retrieval.
- **LLM Integration**: Integrated with LangChain and **Google Gemini** (Free Tier).
- **Local Embeddings**: Uses **HuggingFace** `all-MiniLM-L6-v2` for free, local document indexing.

## Setup

1. **Clone the repository** (if you haven't already).
2. **Create a virtual environment**:
   ```bash
   python3 -m venv venv
   source venv/bin/activate
   ```
3. **Install dependencies**:
   ```bash
   pip install -r requirements.txt
   ```
4. **Configure Environment Variables**:
   Create a `.env` file in the root directory:
   ```env
   GOOGLE_API_KEY=your_google_api_key
   DJANGO_SECRET_KEY=your_secret_key
   DEBUG=True
   ```
5. **Run Migrations**:
   ```bash
   python manage.py migrate
   ```
6. **Start the server**:
   ```bash
   python manage.py runserver
   ```

## API Endpoints

### 1. Upload Document
- **URL**: `/api/upload/`
- **Method**: `POST`
- **Content-Type**: `multipart/form-data`
- **Body**:
  - `file`: The PDF file to upload.
- **Response**: Returns the document metadata.

### 2. Chat
- **URL**: `/api/chat/`
- **Method**: `POST`
- **Content-Type**: `application/json`
- **Body**:
  ```json
  {
    "question": "What is the main topic of the document?"
  }
  ```
- **Response**:
  ```json
  {
    "answer": "The document discusses..."
  }
  ```

## Requirements
- Python 3.10+
- Google Gemini API Key (Get it for free at [aistudio.google.com](https://aistudio.google.com/))
