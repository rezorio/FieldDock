import React from 'react';
import { BrowserRouter, Redirect, Route, Switch } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import JoinHarvest from './pages/JoinHarvest';
import HarvestMap from './pages/HarvestMap';

const PrivateRoute = ({ children, ...rest }) => {
  const { isAuthenticated, loading } = useAuth();
  return (
    <Route
      {...rest}
      render={({ location }) => {
        if (loading) {
          return (
            <div className="flex min-h-screen items-center justify-center bg-paper font-sans text-ink">
              Loading…
            </div>
          );
        }
        return isAuthenticated ? (
          children
        ) : (
          <Redirect to={{ pathname: '/login', state: { from: location } }} />
        );
      }}
    />
  );
};

const AppRoutes = () => (
  <Switch>
    <Route exact path="/" component={Landing} />
    <Route path="/login" component={Login} />
    <Route path="/register" component={Register} />
    <PrivateRoute path="/join">
      <JoinHarvest />
    </PrivateRoute>
    <PrivateRoute path="/harvest/:code">
      <HarvestMap />
    </PrivateRoute>
    <Redirect to="/" />
  </Switch>
);

const App = () => (
  <AuthProvider>
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  </AuthProvider>
);

export default App;
