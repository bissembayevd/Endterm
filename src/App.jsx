import { lazy } from 'react';
import { Route, Routes } from 'react-router-dom';
import RequireAuth from './auth/RequireAuth';
import Login from './pages/Login';
import Signup from './pages/Signup';
import About from './pages/About';
import Profile from './pages/Profile';
import MyRosters from './pages/MyRosters';
import RosterDetails from './pages/RosterDetails';
import Layout from './components/Layout';
import Home from './pages/Home';
import Matches from './pages/Matches';
import NotFound from './pages/NotFound';
import Offline from './pages/Offline';
import TeamDetails from './pages/TeamDetails';
import Teams from './pages/Teams';
import NewsDetails from './pages/NewsDetails';
import FreeAgents from './pages/FreeAgents';
import MatchDetails from './pages/MatchDetails';
import Tournaments from './pages/Tournaments';
import TournamentDetails from './pages/TournamentDetails';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Players = lazy(() => import('./pages/Players'));
const PlayerDetails = lazy(() => import('./pages/PlayerDetails'));

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="about" element={<About />} />
        <Route path="matches" element={<Matches />} />
        <Route path="matches/:matchId" element={<MatchDetails />} />
        <Route path="teams" element={<Teams />} />
        <Route path="teams/:teamId" element={<TeamDetails />} />
        <Route path="free-agents" element={<FreeAgents />} />
        <Route path="players" element={<Players />} />
        <Route path="players/:playerId" element={<PlayerDetails />} />
        <Route path="tournaments" element={<Tournaments />} />
        <Route path="tournaments/:tournamentId" element={<TournamentDetails />} />
        <Route path="news/:newsId" element={<NewsDetails />} />
        <Route path="sign-up" element={<Signup />} />
        <Route path="login" element={<Login />} />
        <Route element={<RequireAuth />}>
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="profile" element={<Profile />} />
          <Route path="my-rosters" element={<MyRosters />} />
          <Route path="my-rosters/:rosterId" element={<RosterDetails />} />
        </Route>
        <Route path="offline" element={<Offline />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
