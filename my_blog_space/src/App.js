import NavigationBar from './components/navigation_bar/navigation_bar.js';
import Cardmodule from './components/card_module.js';
import { BrowserRouter } from 'react-router-dom';


function App() {
  const map = {
    'Title 1': 'description 1',
    'Title 2': 'descrition 2',

  }
  return (

      <>
        <div className="container">
          <BrowserRouter>
            <NavigationBar />
          </BrowserRouter>

          <div className='card_container'>
            {Object.entries(map).map(([title, description], index) => (
                <Cardmodule 
                key={index} 
                title={title} 
                description={description} 
              />
            ))}
          </div>

        </div>
        
      </>

  );
}

export default App;