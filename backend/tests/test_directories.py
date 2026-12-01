"""Server-side search, filters, sorting and pagination for teams, matches and tournaments."""
import tempfile
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

from app.main import create_app


class DirectoryTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory()
        url = 'sqlite:///' + (Path(cls.temp.name) / 'test.db').as_posix()
        cls.client = TestClient(create_app(url))
        cls.client.__enter__()  # runs the lifespan: creates tables and seeds data

    @classmethod
    def tearDownClass(cls):
        cls.client.__exit__(None, None, None)
        cls.temp.cleanup()

    def get(self, path, **params):
        response = self.client.get('/api' + path, params=params)
        self.assertEqual(response.status_code, 200, response.text)
        return response.json()

    def collect(self, path, **params):
        """All items across pages, to check that filters and sorting apply before pagination."""
        first = self.get(path, page=1, pageSize=50, **params)
        self.assertLessEqual(first['total'], 50)
        return first

    # Teams

    def test_teams_default_ranking_order_and_pagination(self):
        page1 = self.get('/teams/directory')
        page3 = self.get('/teams/directory', page=3)
        self.assertEqual((page1['total'], page1['page'], page1['pageSize'], len(page1['items'])), (24, 1, 10, 10))
        self.assertEqual(len(page3['items']), 4)
        rankings = [team['ranking'] for team in self.collect('/teams/directory')['items']]
        self.assertEqual(rankings, sorted(rankings))
        self.assertEqual(len(page1['items'][0]['playerIds']), 5)

    def test_teams_search_country_and_name_sort(self):
        everything = self.collect('/teams/directory')['items']
        sample = everything[0]
        found = self.get('/teams/directory', q=sample['name'][:3].upper())['items']
        self.assertIn(sample['id'], [team['id'] for team in found])
        self.assertTrue(all(sample['name'][:3].lower() in team['name'].lower() for team in found))

        by_country = self.collect('/teams/directory', country=sample['country'])['items']
        self.assertTrue(by_country and all(team['country'] == sample['country'] for team in by_country))

        names = [team['name'].lower() for team in self.collect('/teams/directory', sort='name-desc')['items']]
        self.assertEqual(names, sorted(names, reverse=True))
        self.assertEqual(self.get('/teams/directory', q='no-such-team')['total'], 0)

    def test_team_options_list_each_country_once(self):
        countries = self.get('/teams/directory/options')['countries']
        teams = self.collect('/teams/directory')['items']
        self.assertEqual(countries, sorted({team['country'] for team in teams}))

    # Matches

    def test_matches_status_tournament_team_filters_and_date_sort(self):
        upcoming = self.collect('/matches/directory', status='upcoming')
        completed = self.collect('/matches/directory', status='completed', sort='date-desc')
        self.assertEqual(upcoming['total'] + completed['total'], 40)
        dates = [match['startTime'] for match in upcoming['items']]
        self.assertEqual(dates, sorted(dates))
        dates = [match['startTime'] for match in completed['items']]
        self.assertEqual(dates, sorted(dates, reverse=True))

        sample = completed['items'][0]
        in_tournament = self.collect('/matches/directory', tournament=sample['tournamentId'])['items']
        self.assertTrue(all(match['tournamentId'] == sample['tournamentId'] for match in in_tournament))
        with_team = self.collect('/matches/directory', team=sample['team1Id'])['items']
        self.assertTrue(all(sample['team1Id'] in (match['team1Id'], match['team2Id']) for match in with_team))

    def test_matches_page_is_clamped_and_page_size_is_validated(self):
        last = self.get('/matches/directory', status='completed', page=99)
        self.assertEqual(last['page'], 2)
        self.assertEqual(self.client.get('/api/matches/directory', params={'pageSize': 51}).status_code, 422)
        self.assertEqual(self.client.get('/api/matches/directory', params={'status': 'live'}).status_code, 422)

    # Tournaments

    def test_tournaments_status_filter_and_sorts(self):
        everything = self.get('/tournaments/directory', pageSize=50)
        self.assertEqual(everything['total'], 12)
        self.assertEqual(len(self.get('/tournaments/directory')['items']), 6)
        for status in ('upcoming', 'ongoing', 'completed'):
            items = self.collect('/tournaments/directory', status=status)['items']
            self.assertTrue(all(item['status'] == status for item in items))
        prizes = [item['prizePool'] for item in self.collect('/tournaments/directory', sort='prize-desc')['items']]
        self.assertEqual(prizes, sorted(prizes, reverse=True))
        dates = [item['startDate'] for item in self.collect('/tournaments/directory', sort='date-desc')['items']]
        self.assertEqual(dates, sorted(dates, reverse=True))

    # Players

    def test_player_options_can_be_limited_to_free_agents(self):
        players = self.get('/players')
        free = [player for player in players if player['status'] == 'free-agent']
        options = self.get('/players/directory/options', status='free-agent')
        self.assertEqual(options['countries'], sorted({player['nationality'] for player in free}))
        self.assertEqual(options['roles'], sorted({player['role'] for player in free}))
        everyone = self.get('/players/directory/options')
        self.assertEqual(everyone['countries'], sorted({player['nationality'] for player in players}))
        for country in options['countries']:
            self.assertGreater(self.get('/players/directory', status='free-agent', country=country)['total'], 0)
        self.assertEqual(self.client.get('/api/players/directory/options', params={'status': 'retired'}).status_code, 422)

    def test_directory_routes_do_not_shadow_detail_routes(self):
        team = self.collect('/teams/directory')['items'][0]
        self.assertEqual(self.get('/teams/' + team['id'])['id'], team['id'])
        self.assertEqual(self.client.get('/api/matches/missing-id').status_code, 404)


if __name__ == '__main__':
    unittest.main()
