import './DirectionGrid.css';

export function DirectionGrid({ data }) {
    return (
        <div className="direction-grid">
            {data.map((item, idx) => (
                <div className="direction-column" key={idx}>
                    <div className="direction-area">{item.area.toUpperCase()}</div>
                    <ul className="direction-list">
                        {item.directions.map((name, i) => (
                            <li key={i}>
                                <a href="#" className="direction-link">{name}</a>
                            </li>
                        ))}
                    </ul>
                </div>
            ))}
        </div>
    );
}
