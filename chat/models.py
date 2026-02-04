from django.db import models

class Document(models.Model):
    file = models.FileField(upload_to='documents/')
    name = models.CharField(max_length=255, blank=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name or self.file.name

    def save(self, *args, **kwargs):
        if not self.name:
            self.name = self.file.name
        super().save(*args, **kwargs)

class DatabaseConnection(models.Model):
    name = models.CharField(max_length=255)
    connection_string = models.CharField(max_length=1000) # e.g. sqlite:///db.sqlite3
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.name
