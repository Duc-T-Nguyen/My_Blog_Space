import './navigation_bar.css'; // Your CSS file
import {Link} from 'react-router-dom';
import Togglebar from '../../components/toggle_bar/toggle_bar.js'


const navigation_bar = () => {

return (

    <div className='header_style'>

        <ul>
            <Link to='../pages/navigation_bar_pages/homepage' className='link'>

                Home

            </Link>
        
            <Link to='../pages/navigation_bar_pages/portfolio' className='link'>

                Portfolio

            </Link>
    
            <Link to='../pages/navigation_bar_pages/about' className='link'>

                About

            </Link>

            
        </ul>

        <div className='toggle_box'>
            <Togglebar>
                
            </Togglebar>

        </div>

    </div>
    
    
)


}
export default navigation_bar