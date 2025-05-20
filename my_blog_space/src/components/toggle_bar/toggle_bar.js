import { useState } from "react"
import './toggle_bar.css';
import dark_mode from '../../assests/night.png'
import light_mode from '../../assests/day.png'

const Togglebar = () => {
    const [toggled, set_toggled] = useState(false);
    const toggle_image = () =>{
        set_toggled(!toggled);
    }
    
    return (
        <div>
            <button 
                className={`toggle-btn ${toggled ? 'toggled' : ''}`} 
                onClick={toggle_image}>
                <div className="thumb">
                    <img 
                    src = {toggled ? dark_mode: light_mode} 
                    alt = {toggled ? 'dark_mode' : 'light_mode'}
                    style={ {width:'100%', height: '100%'}}
                    >

                    </img>
                </div>
            </button>
        </div>
    )
}

export default Togglebar