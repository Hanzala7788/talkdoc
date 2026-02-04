from rest_framework import serializers
from .models import Document, DatabaseConnection

class DocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Document
        fields = ['id', 'file', 'name', 'uploaded_at']
        read_only_fields = ['name', 'uploaded_at']

class DatabaseConnectionSerializer(serializers.ModelSerializer):
    class Meta:
        model = DatabaseConnection
        fields = ['id', 'name', 'connection_string', 'created_at']
