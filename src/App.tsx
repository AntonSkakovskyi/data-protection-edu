import {createBrowserRouter, RouterProvider} from "react-router";
import RootLayout from "./components/Layout/RootLayout/RootLayout";
import NumberGenerator from "./pages/NumberGenerator";
import DataGuard from "./pages/DataGuard";


const router = createBrowserRouter([
    {
        path: '/',
        element: <RootLayout />,
        children: [
            { index: true, element: <NumberGenerator /> },
            { path: 'pseudo-random_number_generator', element: <NumberGenerator /> },
            { path: 'data_integrity_guard', element: <DataGuard /> }
        ]
    }
])


function App() {
    return <RouterProvider router={router}/>
}

export default App;
