import './navigation_bar.css'; // Your CSS file
import {Link} from 'react-router-dom';
import Togglebar from '../../components/toggle_bar/toggle_bar.js'
import dark_mode from '../../assests/night.png'
import light_mode from '../../assests/day.png'

const navigation_bar = () => {

return (

    <div className='header_style'>

        <ul>
            <Link to='../pages/homepage' className='link'>

                Home

            </Link>
        
            <Link to='../pages/portfolio' className='link'>

                Portfolio

            </Link>
    
            <Link className='link'>

                About

            </Link>

            
        </ul>

        <div className='toggle_box'>
            <img src={light_mode} alt='' className='light_mode'/>
            
            <img src={dark_mode} alt='' className='dark_mode'/>
        </div>

    </div>
    
    
)


}
export default navigation_bar