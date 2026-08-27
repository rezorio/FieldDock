import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Landing = () => {
  const { isAuthenticated } = useAuth();

  return (
    <div className="relative min-h-screen overflow-hidden bg-olive-deep text-paper">
      <div
        className="absolute inset-0 fd-kenburns"
        style={{
          backgroundImage:
            'linear-gradient(120deg, rgba(31,42,28,0.55) 0%, rgba(28,25,23,0.72) 45%, rgba(31,42,28,0.85) 100%), url("https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=2000&q=80")',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
        aria-hidden
      />

      <div className="relative z-10 flex min-h-screen flex-col justify-end px-6 pb-16 pt-10 sm:px-10 lg:px-16">
        <div className="fd-fade-up max-w-3xl">
          <p className="mb-4 font-mono text-xs uppercase tracking-[0.28em] text-mustard">Field logistics</p>
          <h1 className="font-display text-5xl leading-[0.95] text-paper sm:text-7xl lg:text-8xl">
            FieldDock
          </h1>
          <p className="mt-5 max-w-md text-lg text-paper/85 sm:text-xl">
            Get the truck to the right gate.
          </p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              to={isAuthenticated ? '/join' : '/register'}
              className="fd-cta inline-flex items-center justify-center bg-mustard px-8 py-4 text-base font-semibold text-ink transition hover:brightness-105"
            >
              {isAuthenticated ? 'Open harvest day' : 'Create harvest day'}
            </Link>
            <Link
              to={isAuthenticated ? '/join' : '/login'}
              className="fd-cta inline-flex items-center justify-center border border-paper/40 px-8 py-4 text-base font-medium text-paper transition hover:border-paper"
            >
              {isAuthenticated ? 'Join with code' : 'Log in'}
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Landing;
