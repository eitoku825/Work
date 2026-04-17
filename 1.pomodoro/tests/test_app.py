import pytest
from app import app


@pytest.fixture
def client():
    """Flask テストクライアント"""
    app.config['TESTING'] = True
    with app.test_client() as client:
        yield client


class TestIndexRoute:
    """GET / のテスト"""

    def test_index_returns_200(self, client):
        response = client.get('/')
        assert response.status_code == 200

    def test_index_returns_html(self, client):
        response = client.get('/')
        assert response.content_type.startswith('text/html')

    def test_index_contains_title(self, client):
        response = client.get('/')
        assert 'ポモドーロタイマー'.encode() in response.data

    def test_index_contains_timer_display(self, client):
        response = client.get('/')
        assert b'id="timerDisplay"' in response.data
        assert b'25:00' in response.data

    def test_index_contains_controls(self, client):
        response = client.get('/')
        assert b'id="startBtn"' in response.data
        assert b'id="resetBtn"' in response.data

    def test_index_contains_stats_section(self, client):
        response = client.get('/')
        assert b'id="sessionCount"' in response.data
        assert b'id="totalTime"' in response.data

    def test_index_contains_status(self, client):
        response = client.get('/')
        assert b'id="status"' in response.data
        assert '作業中'.encode() in response.data

    def test_index_contains_svg_progress(self, client):
        response = client.get('/')
        assert b'id="progress"' in response.data
        assert b'<svg' in response.data

    def test_index_links_css(self, client):
        response = client.get('/')
        assert b'style.css' in response.data

    def test_index_links_js(self, client):
        response = client.get('/')
        assert b'timer.js' in response.data


class TestStaticFiles:
    """静的ファイル配信のテスト"""

    def test_css_returns_200(self, client):
        response = client.get('/static/css/style.css')
        assert response.status_code == 200
        assert 'text/css' in response.content_type

    def test_js_returns_200(self, client):
        response = client.get('/static/js/timer.js')
        assert response.status_code == 200
        assert 'javascript' in response.content_type

    def test_nonexistent_returns_404(self, client):
        response = client.get('/nonexistent')
        assert response.status_code == 404
