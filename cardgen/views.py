from django.http import HttpRequest, HttpResponse
from django.shortcuts import render


def index(request: HttpRequest) -> HttpResponse:
    """Render the main Profile Card Generator page."""
    return render(request, "cardgen/index.html")
