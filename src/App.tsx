import {createBrowserRouter, RouterProvider} from "react-router";
import RootLayout from "./components/Layout/RootLayout/RootLayout";
import NumberGenerator from "./pages/NumberGenerator";
import DataGuard from "./pages/DataGuard";
import RC5CipherComponent from "./pages/RC5Hasher";


const router = createBrowserRouter([
    {
        path: '/',
        element: <RootLayout />,
        children: [
            { index: true, element: <NumberGenerator /> },
            { path: 'pseudo-random_number_generator', element: <NumberGenerator /> },
            { path: 'md5_hashing', element: <DataGuard /> },
            { path: 'rc5_hashing', element: <RC5CipherComponent /> }
        ]
    }
])


function App() {
    return <RouterProvider router={router}/>
}

export default App;
