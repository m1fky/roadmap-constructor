import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from './auth-context';
import { Contex } from './Context';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { OwnBody } from './components/Home/OwnBody';
import { SelectType } from './components/SelectPage/SelectType';
import { About } from './components/About/About';
import { RoadmapConstructor } from './components/Constructor/RoadmapConstructor';
import Callback from './components/Callback';
import { RequireAuth } from './require-auth';
import { RequireTeacher } from './require-teacher';
import './styles/main.css';

const queryClient = new QueryClient();

function AppInner() {
    const [id, setId] = useState(() => localStorage.getItem('id') || '');
    const [title, setTitle] = useState(() => localStorage.getItem('title') || '');
    const { pathname } = useLocation();

    useEffect(() => {
        localStorage.setItem('id', id);
    }, [id]);

    useEffect(() => {
        localStorage.setItem('title', title);
    }, [title]);

    useEffect(() => {
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }, [pathname]);

    const isConstructor = pathname === '/constructor';

    return (
        <AuthProvider>
            <Contex.Provider value={{ id, setId, title, setTitle }}>
                {!isConstructor && <Header />}
                <Routes>
                    <Route path="/" element={<OwnBody />} />
                    <Route path="/about" element={<About />} />
                    <Route path="/callback" element={<Callback />} />
                    <Route
                        path="/:id"
                        element={
                            <RequireAuth>
                                <SelectType title={title} />
                            </RequireAuth>
                        }
                    />
                    <Route
                        path="/constructor"
                        element={
                            <RequireTeacher>
                                <RoadmapConstructor />
                            </RequireTeacher>
                        }
                    />
                </Routes>
                {!isConstructor && <Footer />}
            </Contex.Provider>
        </AuthProvider>
    );
}

export default function App() {
    return (
        <QueryClientProvider client={queryClient}>
            <Router>
                <AppInner />
            </Router>
        </QueryClientProvider>
    );
}
