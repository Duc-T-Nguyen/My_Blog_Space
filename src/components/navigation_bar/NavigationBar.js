import './NavigationBar.css';
import { Link } from 'react-router-dom';
import Togglebar from '../toggle_bar/toggle_bar.js';

const NavigationBar = () => {
    return (
        <nav className='header_style'>
            <ul>
                <li>
                    <Link to='/' className='link'>
                        Main
                    </Link>
                </li>
                <li>
                    <Link to='/ContentPage' className='link'>
                        Content Page
                    </Link>
                </li>

                <li>
                    <Link to='/Portfolio' className='link'>
                        Portfolio
                    </Link>
                </li>

                <li>
                    <Link to='/About' className='link'>
                        About
                    </Link>
                </li>

            </ul>

            <div className='toggle_box'>
                <Togglebar />
            </div>
        </nav>
    );
}

export default NavigationBar;