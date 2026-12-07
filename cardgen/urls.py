from django.urls import path

from . import views

app_name = "cardgen"

urlpatterns = [
    path("", views.index, name="index"),
    path("api/ascii/", views.api_ascii, name="api_ascii"),
    path("api/ascii/presets/", views.api_ascii_presets, name="api_ascii_presets"),
]
