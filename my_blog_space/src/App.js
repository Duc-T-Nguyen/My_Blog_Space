import NavigationBar from './components/navigation_bar/navigation_bar.js';
import { BrowserRouter } from 'react-router-dom';


function App() {
  return (

    <div className="container">
      <BrowserRouter>
        <NavigationBar/>
      </BrowserRouter>
      
    </div>

  );
}

export default App;