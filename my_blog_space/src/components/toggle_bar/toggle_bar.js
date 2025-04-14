import { useState } from "react"
import './toggle_bar.css';

const Togglebar = () => 
    {
    
    const [toggled, set_toggled] = useState(false)
    return(
            <div>
                <button className={`toggle-btn ${toggled ? 'toggled' : ''}}`} onClick={() => set_toggled(!toggled)}>
                    <div className="thumb">

                    </div>
                </button>

            </div>
        )

    }
    export default Togglebar