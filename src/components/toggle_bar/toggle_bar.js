import './toggle_bar.css';
import dark_mode from '../../assests/night.png';
import light_mode from '../../assests/day.png';
import { useTheme } from '../../context/ThemeContext.js';

const Togglebar = () => {
    const { isDark, toggleTheme } = useTheme();

    return (
        <div>
            <button
                type="button"
                className={`toggle-btn ${isDark ? 'toggled' : ''}`}
                onClick={toggleTheme}
                aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
                aria-pressed={isDark}
            >
                <div className="thumb">
                    <img
                        src={isDark ? dark_mode : light_mode}
                        alt={isDark ? 'dark_mode' : 'light_mode'}
                        style={{ width: '100%', height: '100%' }}
                    />
                </div>
            </button>
        </div>
    );
};

export default Togglebar;
