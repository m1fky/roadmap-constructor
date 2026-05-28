import React from "react";
import { Link } from "react-router-dom";
import { useAuth } from '../auth-context';

export function Header() {
    const { user, login, logout, isLoading, isTeacher } = useAuth();

    return (
        <header>
            <div className="container-header">
                <div className="header">
                    <Link to="/" className="header__logo">
                        <img src="/accets/images/ЛОГО.svg" alt="Логотип ТПУ" style={{ height: '60px', width: 'auto' }} />
                    </Link>
                    <div className="header__nav">
                        <nav className="nav">
                            <Link to="/" className="nav__link">Главная</Link>
                            <Link to="/about" className="nav__link">О нас</Link>
                            <Link to="/roadmaps" className="nav__link">Дорожные карты</Link>
                            {isTeacher && (
                                <Link to="/constructor" className="nav__link">Конструктор</Link>
                            )}
                            {isLoading ? null : user ? (
                                <span
                                    style={{ cursor: 'pointer' }}
                                    className="btn"
                                    onClick={logout}
                                >
                                    {user.name}
                                </span>
                            ) : (
                                <button className="btn" onClick={login}>Войти</button>
                            )}
                        </nav>
                    </div>
                </div>
            </div>
        </header>
    );
}

export default Header;
