import React from 'react';
import Header from "../Header/Header";
import {Outlet} from "react-router";

const RootLayout = () => {
    return (
        <>
            <Header/>
            <main style={{width: '60%', margin: '0 auto'}}>
                <Outlet/>
            </main>
        </>
    );
};

export default RootLayout;