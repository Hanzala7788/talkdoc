from rest_framework import status, views
from rest_framework.response import Response
from .models import DatabaseConnection, Document
from .serializers import DatabaseConnectionSerializer, DocumentSerializer
from .utils import get_sql_answer, get_document_answer, process_document

# --- Document Views ---
class DocumentUploadView(views.APIView):
    def get(self, request):
        documents = Document.objects.all().order_by('-uploaded_at')
        serializer = DocumentSerializer(documents, many=True)
        return Response(serializer.data)

    def post(self, request, *args, **kwargs):
        serializer = DocumentSerializer(data=request.data)
        if serializer.is_valid():
            document = serializer.save()
            try:
                process_document(document.file.path, document.id)
                return Response(serializer.data, status=status.HTTP_201_CREATED)
            except Exception as e:
                return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class DocumentDetailView(views.APIView):
    def delete(self, request, pk):
        try:
            doc = Document.objects.get(pk=pk)
            doc.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
        except Document.DoesNotExist:
            return Response(status=status.HTTP_404_NOT_FOUND)

# --- Database Views ---
class DatabaseConnectView(views.APIView):
    def get(self, request):
        connections = DatabaseConnection.objects.all().order_by('-created_at')
        serializer = DatabaseConnectionSerializer(connections, many=True)
        return Response(serializer.data)

    def post(self, request):
        serializer = DatabaseConnectionSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class DatabaseDetailView(views.APIView):
    def delete(self, request, pk):
        try:
            db_conn = DatabaseConnection.objects.get(pk=pk)
            db_conn.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
        except DatabaseConnection.DoesNotExist:
            return Response(status=status.HTTP_404_NOT_FOUND)

# --- Unified Chat View ---
class ChatView(views.APIView):
    def post(self, request, *args, **kwargs):
        question = request.data.get('question')
        history = request.data.get('history', [])
        db_id = request.data.get('db_id')
        doc_id = request.data.get('doc_id')
        mode = request.data.get('mode', 'database')
        
        if not question:
            return Response({"error": "Question is required"}, status=status.HTTP_400_BAD_REQUEST)
        
        try:
            if mode == 'database':
                if not db_id:
                    return Response({"error": "db_id is required for database mode"}, status=status.HTTP_400_BAD_REQUEST)
                answer = get_sql_answer(db_id, question, history)
            else:
                if not doc_id:
                    return Response({"error": "doc_id is required for document mode"}, status=status.HTTP_400_BAD_REQUEST)
                answer = get_document_answer(question, doc_id, history)
                
            return Response({"answer": answer}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
