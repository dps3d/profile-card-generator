from django.test import SimpleTestCase
from django.urls import reverse


class IndexViewTests(SimpleTestCase):
    def test_index_returns_ok_and_title(self) -> None:
        response = self.client.get(reverse("cardgen:index"))
        self.assertEqual(response.status_code, 200)
        self.assertContains(response, "Profile Card Generator")
