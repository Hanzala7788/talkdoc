from django.urls import path
from .views import (
    DatabaseConnectView, 
    DatabaseDetailView, 
    DocumentUploadView, 
    DocumentDetailView,
    ChatView
)

urlpatterns = [
    path('databases/', DatabaseConnectView.as_view(), name='database-connect'),
    path('databases/<int:pk>/', DatabaseDetailView.as_view(), name='database-detail'),
    path('documents/', DocumentUploadView.as_view(), name='document-upload'),
    path('documents/<int:pk>/', DocumentDetailView.as_view(), name='document-detail'),
    path('chat/', ChatView.as_view(), name='chat'),
]
