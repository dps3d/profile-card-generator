from django.urls import path

from . import views

app_name = "cardgen"

urlpatterns = [
    path("", views.index, name="index"),
]
