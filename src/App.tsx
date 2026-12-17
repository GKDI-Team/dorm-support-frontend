import {Navigate, BrowserRouter, Route, Routes} from 'react-router-dom';
import {AuthProvider} from './auth/AuthContext';
import {RequireAuth, RequireRole} from './auth/RequireAuth';
import Layout from './components/Layout';
import LoginPage from './pages/LoginPage';
import OverviewPage from './pages/OverviewPage';
import IssuesPage from './pages/IssuesPage';
import CreateIssuePage from './pages/CreateIssuePage';
import IssueDetailsPage from './pages/IssueDetailsPage';
import UsersPage from './pages/UsersPage';
import NotFoundPage from './pages/NotFoundPage';

export default function App() {
    return (
        <BrowserRouter>
            <AuthProvider>
                <Routes>
                    <Route path="/login" element={<LoginPage/>}/>

                    <Route element={<RequireAuth><Layout/></RequireAuth>}>
                        <Route path="/" element={<Navigate to="/issues" replace/>}/>
                        <Route path="/profile" element={<OverviewPage/>}/>
                        <Route path="/issues" element={<IssuesPage/>}>
                            <Route path="new" element={<RequireRole role="RESIDENT"><CreateIssuePage/></RequireRole>}/>
                            <Route path=":issueId" element={<IssueDetailsPage/>}/>
                        </Route>
                        <Route
                            path="/users"
                            element={<RequireRole role="ADMIN"><UsersPage/></RequireRole>}
                        />
                    </Route>

                    <Route path="*" element={<NotFoundPage/>}/>
                </Routes>
            </AuthProvider>
        </BrowserRouter>
    );
}
