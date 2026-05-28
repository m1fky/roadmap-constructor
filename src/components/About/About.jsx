import './About.css';

const features = [
    {
        color: 'rgba(130, 73, 157, 1)',
        title: 'Визуальные дорожные карты',
        text: 'Все дисциплины, их связи и последовательность — в одном наглядном графе. Никаких PDF и таблиц.',
    },
    {
        color: 'rgba(73, 150, 157, 1)',
        title: 'Полная программа',
        text: 'Весь путь от первого курса до диплома: предметы, описания, полезные ресурсы.',
    },
    {
        color: 'rgba(222, 139, 56, 1)',
        title: 'Сравни направления',
        text: 'Изучи и сравни образовательные программы разных направлений и форм обучения.',
    },
    {
        color: 'rgba(41, 99, 166, 1)',
        title: 'Актуальные данные',
        text: 'Информация по программам ТПУ, которую поддерживают и обновляют преподаватели.',
    },
];

const steps = [
    { num: '01', title: 'Выбери уровень', text: 'Бакалавриат, магистратура или аспирантура.' },
    { num: '02', title: 'Найди направление', text: 'Просмотри список и выбери интересующее.' },
    { num: '03', title: 'Изучи карту', text: 'Дисциплины, связи, описания и ресурсы.' },
    { num: '04', title: 'Сделай выбор', text: 'Выбери программу, которая подходит тебе.' },
];

const audience = [
    {
        color: 'rgba(130, 73, 157, 1)',
        title: 'Абитуриентам',
        text: 'Хочешь поступить в ТПУ, но не знаешь что выбрать? Сравни программы разных направлений и найди своё.',
    },
    {
        color: 'rgba(73, 150, 157, 1)',
        title: 'Студентам',
        text: 'Уже учишься? Посмотри свою программу целиком, узнай что ждёт впереди и подготовься заранее.',
    },
    {
        color: 'rgba(222, 139, 56, 1)',
        title: 'Преподавателям',
        text: 'Инструмент для создания и редактирования дорожных карт доступен в личном кабинете.',
    },
];


export function About() {
    return (
        <div className="about-page">
            <div className="about-hero">
                <div className="about-hero__inner">
                    <div className="about-hero__label">О проекте</div>
                    <h1 className="about-hero__title">Roadmap.<span className="about-hero__accent">tpu</span></h1>
                    <p className="about-hero__sub">
                        Образовательный навигатор Томского политехнического университета.<br />
                        Помогаем студентам и абитуриентам разобраться в программах подготовки.
                    </p>
                </div>
            </div>

            <div className="about-section about-section--light">
                <div className="about-section__inner">
                    <h2 className="about-section__title">Что такое Roadmap.tpu?</h2>
                    <p className="about-section__text">
                        Roadmap.tpu — сервис НИ ТПУ, где учебные программы представлены как наглядные
                        интерактивные дорожные карты. Ты видишь весь путь обучения целиком: предметы,
                        их последовательность и связи, описания и ресурсы для подготовки.
                    </p>
                    <div className="about-features">
                        {features.map((f, i) => (
                            <div className="about-feature" key={i} style={{ borderTop: `4px solid ${f.color}` }}>
                                <div className="about-feature__title">{f.title}</div>
                                <div className="about-feature__text">{f.text}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="about-section about-section--dark">
                <div className="about-section__inner">
                    <h2 className="about-section__title about-section__title--white">Для кого?</h2>
                    <div className="about-audience">
                        {audience.map((a, i) => (
                            <div key={i}>
                                <div className="about-audience__card" style={{ background: a.color }}>
                                    <div className="about-audience__title">{a.title}</div>
                                    <div className="about-audience__text">{a.text}</div>
                                </div>
                                <div className="about-audience__strip" style={{ background: 'var(--yellow)' }} />
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <div className="about-section about-section--light">
                <div className="about-section__inner">
                    <h2 className="about-section__title">Как это работает?</h2>
                    <div className="about-steps">
                        {steps.map((s, i) => (
                            <div className="about-step" key={i}>
                                <div className="about-step__num">{s.num}</div>
                                <div className="about-step__title">{s.title}</div>
                                <div className="about-step__text">{s.text}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
