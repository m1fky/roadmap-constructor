export function Footer() {
    const date = new Date().getFullYear();

    return (
        <div className="container-footer">
            <div className="container-footer_content" style={{ alignItems: 'flex-start' }}>
                <div className="div">
                    <div className="footer_logo">
                        <img src='/accets/images/ЛОГО.svg' alt="Логотип ТПУ" style={{ height: '60px', width: 'auto' }} />
                    </div>
                    <div className="footer_content_name">
                        © {date} Национальный исследовательский <br />Томский политехнический университет
                    </div>
                    <a href="https://abiturient.tpu.ru/" target="_blank" rel="noopener noreferrer" className="footer_label" style={{ display: 'block', cursor: 'pointer' }}>
                        Приемная комиссия ТПУ
                    </a>
                    <img className="rect" src="/accets/images/Rect.svg" alt="" />
                    <div className="footer_contact">Главный корпус ТПУ, офис 131В, г. Томск, проспект<br />Ленина, 30</div>
                    <div className="footer_contact">8-800-350-28-09 (для граждан РФ)</div>
                    <div className="footer_contact">+7 (3822) 60-99-09 (для иностранных граждан)</div>
                    <div className="footer_contact"><u>abiturient@tpu.ru</u></div>
                </div>
                <div style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', marginTop: '70px', gap: '10px' }}>
                    <img src="/accets/images/logo-light.svg" alt="Roadmap" style={{ height: '40px', width: 'auto' }} />
                    <span className="footer_roadmap" style={{ marginTop: 0 }}>Roadmap.tpu</span>
                </div>
            </div>
        </div>
    );
}

export default Footer;
