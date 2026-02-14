import React, { useState, useEffect } from 'react';

const ThemeSwitcher = () => {
    // Available daisyUI themes
    const themes = [
        'light',
        'dark',
        'cupcake',
        'bumblebee',
        'emerald',
        'corporate',
        'synthwave',
        'retro',
        'cyberpunk',
        'valentine',
        'halloween',
        'garden',
        'forest',
        'aqua',
        'lofi',
        'pastel',
        'fantasy',
        'wireframe',
        'black',
        'luxury',
        'dracula',
        'cmyk',
        'autumn',
        'business',
        'acid',
        'lemonade',
        'night',
        'coffee',
        'winter'
    ];

    const [currentTheme, setCurrentTheme] = useState(localStorage.getItem('theme') || 'dracula')
    const [isOpen, setIsOpen] = useState(false);

    const handleThemeChange = (theme: string) => {
        setCurrentTheme(theme);
        setIsOpen(false);
    };

    useEffect(() => {
        // Apply theme to document
        document.documentElement.setAttribute('data-theme', currentTheme);
        localStorage.setItem('theme', currentTheme)
    }, [currentTheme]);

    useEffect(() => {
        // Handle clicking outside to close dropdown
        const handleClickOutside = (event: MouseEvent) => {
            if (
                event.target instanceof HTMLElement &&
                event.target.id != 'themeSwitcher' &&
                event.target.id != 'themeSwitcherButton'
            ) {
                setIsOpen(false);
            }
        };

        if (isOpen) {
            document.addEventListener('click', handleClickOutside);
        }

        return () => {
            document.removeEventListener('click', handleClickOutside);
        };
    }, [isOpen]);

    return (
        <div className="relative">
            <div
                id="themeSwitcherButton"
                className="btn btn-ghost gap-1"
                onClick={() => setIsOpen(!isOpen)}
            >
                <svg
                    className="w-5 h-5"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                >
                    <path
                        fillRule="evenodd"
                        d="M10 2a1 1 0 011 1v1a1 1 0 11-2 0V3a1 1 0 011-1zm4 8a4 4 0 11-8 0 4 4 0 018 0zm-.464 4.95l.707.707a1 1 0 001.414-1.414l-.707-.707a1 1 0 00-1.414 1.414zm2.12-10.607a1 1 0 010 1.414l-.706.707a1 1 0 11-1.414-1.414l.707-.707a1 1 0 011.414 0zM17 11a1 1 0 100-2h-1a1 1 0 100 2h1zm-7 4a1 1 0 011 1v1a1 1 0 11-2 0v-1a1 1 0 011-1zM5.05 6.464A1 1 0 106.465 5.05l-.708-.707a1 1 0 00-1.414 1.414l.707.707zm1.414 8.486l-.707.707a1 1 0 01-1.414-1.414l.707-.707a1 1 0 011.414 1.414zM4 11a1 1 0 100-2H3a1 1 0 000 2h1z"
                        clipRule="evenodd"
                    />
                </svg>
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" className="lucide lucide-chevron-down-icon lucide-chevron-down"><path d="m6 9 6 6 6-6" /></svg>
            </div>
            {isOpen && (
                <ul
                    id='themeSwitcher'
                    className="absolute top-12 right-0 menu p-2 shadow-2xl bg-base-300 rounded-box w-[375px] max-h-96 overflow-y-auto z-[10]"
                    onMouseLeave={() => setIsOpen(false)}
                >
                    {themes.map((theme) => (
                        <li key={theme}>
                            <button
                                className={`${currentTheme === theme ? 'active' : ''
                                    } capitalize`}
                                onClick={() => handleThemeChange(theme)}
                            >
                                <div className="flex items-center gap-2">
                                    <div
                                        className="w-3 h-3 rounded-full"
                                        style={{
                                            backgroundColor: theme === 'dark' ? '#1d232a' :
                                                theme === 'light' ? '#ffffff' :
                                                    theme === 'cupcake' ? '#faf7f5' :
                                                        theme === 'bumblebee' ? '#fef3c7' :
                                                            theme === 'emerald' ? '#065f46' :
                                                                theme === 'corporate' ? '#4338ca' :
                                                                    theme === 'synthwave' ? '#e779c1' :
                                                                        theme === 'retro' ? '#f59e0b' :
                                                                            theme === 'cyberpunk' ? '#ffff00' :
                                                                                theme === 'valentine' ? '#e91e63' :
                                                                                    theme === 'halloween' ? '#ff6600' :
                                                                                        theme === 'garden' ? '#10b981' :
                                                                                            theme === 'forest' ? '#166534' :
                                                                                                theme === 'aqua' ? '#06b6d4' :
                                                                                                    theme === 'lofi' ? '#0f0f0f' :
                                                                                                        theme === 'pastel' ? '#d1c1d7' :
                                                                                                            theme === 'fantasy' ? '#6b21a8' :
                                                                                                                theme === 'wireframe' ? '#b8b8b8' :
                                                                                                                    theme === 'black' ? '#000000' :
                                                                                                                        theme === 'luxury' ? '#ffffff' :
                                                                                                                            theme === 'dracula' ? '#ff79c6' :
                                                                                                                                theme === 'cmyk' ? '#0891b2' :
                                                                                                                                    theme === 'autumn' ? '#8b5a2b' :
                                                                                                                                        theme === 'business' ? '#1e293b' :
                                                                                                                                            theme === 'acid' ? '#ff00ff' :
                                                                                                                                                theme === 'lemonade' ? '#519903' :
                                                                                                                                                    theme === 'night' ? '#0f3460' :
                                                                                                                                                        theme === 'coffee' ? '#db924b' :
                                                                                                                                                            theme === 'winter' ? '#047aed' :
                                                                                                                                                                '#64748b'
                                        }}
                                    />
                                    {theme}
                                    {currentTheme === theme && (
                                        <svg className="w-4 h-4 ml-auto" fill="currentColor" viewBox="0 0 20 20">
                                            <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                        </svg>
                                    )}
                                </div>
                            </button>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};

export default ThemeSwitcher;