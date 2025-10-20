import React from 'react';
import classes from "./Header.module.scss";
import {NavLink} from "react-router";

const Header = () => {
    return (
        <header className={classes.header}>
            <nav className={classes.navigation}>
                <NavLink
                    to="/pseudo-random_number_generator"
                    className={({ isActive }) => (isActive ? classes.active : undefined)}
                >
                    LAB 1
                </NavLink>
                <NavLink
                    to="/md5_hashing"
                    className={({ isActive }) => (isActive ? classes.active : undefined)}
                >
                    LAB 2
                </NavLink>
                <NavLink
                    to="/rc5_hashing"
                    className={({ isActive }) => (isActive ? classes.active : undefined)}
                >
                    LAB 3
                </NavLink>
            </nav>
        </header>
    );
};

export default Header;