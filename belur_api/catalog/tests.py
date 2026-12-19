from unittest.mock import patch

from django.test import SimpleTestCase


class HealthCheckTests(SimpleTestCase):
	@patch("core.views.connection.cursor")
	def test_health_check_runs_minimal_database_query(self, mock_cursor):
		cursor = mock_cursor.return_value.__enter__.return_value

		response = self.client.get("/health/")

		self.assertEqual(response.status_code, 200)
		self.assertEqual(
			response.json(),
			{"status": "healthy", "database": "connected"},
		)
		cursor.execute.assert_called_once_with("SELECT 1")
		cursor.fetchone.assert_called_once_with()
