import React, { useState, useCallback, useRef, startTransition } from 'react';
import ReactFlow, {
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
  MarkerType,
  Handle,
  Position,
  NodeResizer,
  useReactFlow,
  ReactFlowProvider,
  getRectOfNodes,
  getTransformForBounds,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { Trash2, ChevronDown, ChevronRight, BookOpen, Info, GraduationCap, AlertCircle, Target, Check, Download, Upload, Undo, Redo, Edit2, Copy, Clipboard, X } from 'lucide-react';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';
import { toPng } from 'html-to-image';
import logo from '../../assets/logo.svg';
import journalSvg from '../../assets/journalBookmark.svg';
import constructorSvg from '../../assets/constructor.svg';
import searchSvg from '../../assets/search.svg';
import mapSvg from '../../assets/map.svg';
import gearSvg from '../../assets/gear.svg';
import plusSvg from '../../assets/plus.svg';

// Константы для раскрываемых блоков
const EXP_ITEM_WIDTH = 172;
const EXP_ITEM_HEIGHT = 68;
const EXP_GAP = 12;
const EXP_PADDING_Y = 16; // 8 сверху и снизу
const EXP_PADDING_X = 24; // Отступ слева и справа от границы в раскрытом виде

// SVG пути для стрелок (заглушки)
const svgPaths = {
  p320e4400: "M6.5 1L6.5 12",
  pb0e61c0: "M1 6.5L12 6.5",
  p3f400200: "M6.5 1L6.5 12",
  p32773b00: "M1 6.5L12 6.5"
};

// Разделитель секции с меткой
function SectionDivider({ label, color }) {
  return (
    <div className="flex items-center mb-4">
      <div className="h-[2px] w-12 mr-3 flex-shrink-0" style={{ backgroundColor: color }} />
      <div className="bg-white h-[24px] rounded-[30px] px-4 border-2" style={{ borderColor: color, minWidth: '200px' }}>
        <div className="h-[24px] flex items-center justify-center">
          <div className="text-[13px] font-bold text-center whitespace-nowrap" style={{ color, fontFamily: 'ALS Sirius, sans-serif', letterSpacing: '1.17px' }}>
            {label}
          </div>
        </div>
      </div>
    </div>
  );
}

// Пункт меню с кружком
function MenuItem({ text, top, left, color }) {
  return (
    <>
      <div className="absolute left-[40px] size-[16px]" style={{ top: `${top}px` }}>
        <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 16 16">
          <circle cx="8" cy="8" r="7" stroke={color} strokeWidth="2" />
        </svg>
      </div>
      <div className="absolute flex flex-col font-['ALS_Sirius:Regular',sans-serif] justify-center leading-[0] not-italic text-[13px] text-black text-center text-nowrap tracking-[1.17px]" style={{ left: `${left}px`, top: `${top + 8}px`, transform: 'translate(-50%, -50%)' }}>
        <p className="leading-[normal] whitespace-pre">{text}</p>
      </div>
    </>
  );
}

// Тег (Статья, Учебник)
function Tag({ type, color, top }) {
  return (
    <div className="absolute box-border content-stretch flex gap-[10px] items-center justify-center left-[40px] overflow-clip px-[7px] py-[2px] rounded-[7px]" style={{ backgroundColor: color, top: `${top}px` }}>
      <div className="flex flex-col font-['ALS_Sirius:Bold',sans-serif] justify-center leading-[0] not-italic relative shrink-0 text-[13px] text-center text-nowrap text-white tracking-[1.17px]">
        <p className="leading-[normal] whitespace-pre">{type}</p>
      </div>
    </div>
  );
}

// Ссылка на ресурс
function ResourceLink({ text, url, top }) {
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className="absolute flex flex-col font-['ALS_Sirius:Regular',sans-serif] justify-center leading-[0] not-italic text-[13px] text-black text-center text-nowrap tracking-[1.17px] hover:underline" style={{ left: '263.5px', top: `${top + 10}px`, transform: 'translate(-50%, -50%)' }}>
      <p className="leading-[normal] whitespace-pre">{text}</p>
    </a>
  );
}

// Заголовок страницы
function PageTitle({ text }) {
  return (
    <div className="absolute flex flex-col font-['ALS_Sirius:Bold',sans-serif] justify-center leading-[0] left-[182.5px] not-italic text-[36px] text-black text-center text-nowrap top-[119.5px] tracking-[3.24px] translate-x-[-50%] translate-y-[-50%]">
      <p className="leading-[normal] whitespace-pre">{text}</p>
    </div>
  );
}

// Основной текстовый блок
function TextContent({ children }) {
  return (
    <div className="absolute flex flex-col font-['Roboto:Light',sans-serif] font-light justify-center leading-[normal] left-[40px] text-[16px] text-black top-[356px] tracking-[1.44px] translate-y-[-50%] w-[547px]" style={{ fontVariationSettings: "'wdth' 100" }}>
      {children}
    </div>
  );
}

// Стрелка
function Arrow({ type = 'down' }) {
  const isClose = type === 'close';
  return (
    <div className={isClose ? "block relative size-[12px]" : "h-[10.401px] relative w-[5px]"}>
      <div className={isClose ? "absolute inset-[-4.17%]" : "absolute inset-[-4.8%_-10%]"}>
        <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox={isClose ? "0 0 13 13" : "0 0 6 12"}>
          <g>
            <path d={isClose ? svgPaths.p320e4400 : svgPaths.p3f400200} stroke="var(--stroke-0, #585860)" strokeLinecap="round" />
            <path d={isClose ? svgPaths.pb0e61c0 : svgPaths.p32773b00} stroke="var(--stroke-0, #585860)" strokeLinecap="round" />
          </g>
        </svg>
      </div>
    </div>
  );
}

// Кнопка "Изменить статус"
function StatusButton({ onClick, value, onChange }) {
  return (
    <div className="relative w-full">
      <select 
        value={value || ''} 
        onChange={onChange}
        className="bg-white w-full px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer border border-gray-300 appearance-none pr-10 text-sm text-gray-900"
      >
        <option value="">Изменить статус</option>
        <option value="not_started">Не начато</option>
        <option value="in_progress">В процессе</option>
        <option value="completed">Завершено</option>
      </select>
      <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
        <ChevronDown size={16} className="text-gray-500" />
      </div>
    </div>
  );
}

// Кнопка закрытия
function CloseButton({ onClick }) {
  return (
    <div className="absolute flex h-[calc(1px*((var(--transform-inner-width)*1)+(var(--transform-inner-height)*0)))] items-center justify-center left-[575px] top-[53px] w-[calc(1px*((var(--transform-inner-height)*1)+(var(--transform-inner-width)*0)))]" style={{ "--transform-inner-width": "11.984375", "--transform-inner-height": "11.984375" }}>
      <button onClick={onClick} className="flex-none rotate-[270deg] cursor-pointer hover:opacity-70 transition-opacity">
        <Arrow type="close" />
      </button>
    </div>
  );
}

const RoadmapNode = ({ data, selected, id }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [label, setLabel] = useState(data.label);
  
  // Синхронизируем label с data при изменении
  React.useEffect(() => {
    setLabel(data.label);
  }, [data.label]);
  
  // Мемоизируем стили узла
  const nodeStyle = React.useMemo(() => {
    return {
      background: (data.blockType === 'sectionTitle' || data.blockType === 'description' || data.blockType === 'expandable') ? 'transparent' : (data.background || '#fef3c7'),
      color: data.color || '#78350f',
      border: (data.blockType === 'sectionTitle' || data.blockType === 'description') ? 'none' : (data.blockType === 'expandable' ? (data.isExpanded ? '2px solid #000' : '2px solid #000') : `2px solid ${data.borderColor || '#fbbf24'}`),
      borderRadius: data.borderRadius || '8px',
      padding: data.blockType === 'expandable' ? (data.isExpanded ? `${EXP_PADDING_Y}px ${EXP_PADDING_X}px` : '8px') : '12px 16px',
      fontSize: data.fontSize || '14px',
      fontWeight: data.isBold ? '700' : '400',
      fontFamily: data.fontFamily || 'ALS Sirius',
      textDecoration: data.isUnderline ? 'underline' : 'none',
      textDecorationSkipInk: data.isUnderline ? 'none' : undefined,
      display: 'flex',
      alignItems: data.blockType === 'expandable' && !data.isExpanded ? 'center' : 'flex-start',
      justifyContent: data.textAlign === 'left' ? 'flex-start' : data.textAlign === 'right' ? 'flex-end' : 'center',
      width: '100%',
      height: '100%',
      cursor: data.blockType === 'expandable' ? (data.isExpanded ? 'default' : 'pointer') : (isEditing ? 'text' : 'grab'),
      boxSizing: 'border-box',
      lineHeight: '1.4',
      position: 'relative',
      overflow: 'visible',
      pointerEvents: 'auto',
    };
  }, [data.background, data.color, data.borderColor, data.borderRadius, data.fontSize, data.isBold, data.fontFamily, data.isItalic, data.isUnderline, data.textAlign, data.blockType, data.isExpanded, isEditing]);

  // Мемоизируем стили текста с курсивом
  const textSpanStyle = React.useMemo(() => ({
    transform: data.isItalic ? 'skewX(-12deg)' : 'none',
    transformOrigin: 'left center',
    display: 'inline-block',
    width: '100%'
  }), [data.isItalic]);

  const handleDoubleClick = (e) => {
    e.stopPropagation();
    setIsEditing(true);
  };

  const handleBlur = () => {
    setIsEditing(false);
    if (data.onLabelChange) {
      data.onLabelChange(id, label);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleBlur();
    }
    if (e.key === 'Escape') {
      setIsEditing(false);
      setLabel(data.label);
    }
  };

  return (
    <>
      <NodeResizer
        isVisible={selected}
        minWidth={100}
        minHeight={40}
        handleStyle={{
          width: '8px',
          height: '8px',
          borderRadius: '50%',
          background: '#6366f1',
          border: '2px solid white',
        }}
      />
      
      <div
        onDoubleClick={handleDoubleClick}
        style={nodeStyle}
      >
        <Handle type="target" position={Position.Top} id="top" className="react-flow__handle-export-hide" style={{ background: '#2563eb', width: '12px', height: '12px', border: '2px solid white', zIndex: 3 }} />
        <Handle type="target" position={Position.Left} id="left" className="react-flow__handle-export-hide" style={{ background: '#2563eb', width: '12px', height: '12px', border: '2px solid white', zIndex: 3 }} />
        <Handle type="target" position={Position.Right} id="right" className="react-flow__handle-export-hide" style={{ background: '#2563eb', width: '12px', height: '12px', border: '2px solid white', zIndex: 3 }} />
        <Handle type="target" position={Position.Bottom} id="bottom" className="react-flow__handle-export-hide" style={{ background: '#2563eb', width: '12px', height: '12px', border: '2px solid white', zIndex: 3 }} />
        
        <Handle type="source" position={Position.Top} id="top-source" className="react-flow__handle-export-hide" style={{ background: '#2563eb', width: '12px', height: '12px', border: '2px solid white', zIndex: 3 }} />
        <Handle type="source" position={Position.Left} id="left-source" className="react-flow__handle-export-hide" style={{ background: '#2563eb', width: '12px', height: '12px', border: '2px solid white', zIndex: 3 }} />
        <Handle type="source" position={Position.Right} id="right-source" className="react-flow__handle-export-hide" style={{ background: '#2563eb', width: '12px', height: '12px', border: '2px solid white', zIndex: 3 }} />
        <Handle type="source" position={Position.Bottom} id="bottom-source" className="react-flow__handle-export-hide" style={{ background: '#2563eb', width: '12px', height: '12px', border: '2px solid white', zIndex: 3 }} />

        {isEditing ? (
          <textarea
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            autoFocus
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'transparent',
              border: 'none',
              outline: 'none',
              color: 'inherit',
              fontSize: 'inherit',
              fontWeight: 'inherit',
              fontFamily: 'inherit',
              fontStyle: 'inherit',
              textDecoration: 'inherit',
              textAlign: 'inherit',
              width: '100%',
              height: '100%',
              resize: 'none',
              lineHeight: '1.4',
            }}
          />
        ) : (
          data.blockType === 'expandable' ? (
            <>
              {/* Когда блок свернут - показывается блок с названием */}
              {!data.isExpanded && (
                <div 
                  onClick={(e) => {
                    e.stopPropagation();
                    if (data.onToggleExpand) {
                      data.onToggleExpand(id);
                    }
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#fde68a';
                    e.currentTarget.style.transform = 'scale(1.02)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = '#fdcf67';
                    e.currentTarget.style.transform = 'scale(1)';
                  }}
                  style={{
                    width: '100%',
                    height: '100%',
                    minHeight: EXP_ITEM_HEIGHT,
                    background: '#fdcf67',
                    color: '#000',
                    border: '2px solid #1d1d1d',
                    borderRadius: 8,
                    padding: '16px 20px',
                    fontWeight: 500,
                    textAlign: 'center',
                    fontFamily: data.fontFamily || 'ALS Sirius',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    boxSizing: 'border-box',
                    cursor: 'pointer',
                    position: 'relative',
                    transition: 'all 0.2s ease',
                    wordBreak: 'break-word',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}>
                  {data.label || 'Раскрываемая тема'}
                </div>
              )}
              {/* Когда блок раскрыт - показывается кнопка закрытия и дочерние ноды */}
              {data.isExpanded && (
                <button
                  onClick={(e) => { 
                    e.stopPropagation(); 
                    e.preventDefault();
                    e.nativeEvent?.stopImmediatePropagation?.();
                    if (data.onToggleExpand) {
                      data.onToggleExpand(id); 
                    }
                  }}
                  onMouseDown={(e) => {
                    e.stopPropagation();
                    e.nativeEvent?.stopImmediatePropagation?.();
                  }}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                  }}
                  title="Свернуть"
                  style={{ 
                    position: 'absolute', 
                    top: -12, 
                    right: -12, 
                    width: 28, 
                    height: 28, 
                    borderRadius: '50%', 
                    border: '2px solid #1d1d1d', 
                    background: '#fff', 
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 22, 
                    lineHeight: 1,
                    fontWeight: 'bold',
                    cursor: 'pointer', 
                    boxShadow: '0 2px 6px rgba(0,0,0,0.25)', 
                    zIndex: 10001,
                    padding: 0,
                    margin: 0,
                    color: '#1d1d1d',
                    transition: 'all 0.2s ease',
                    pointerEvents: 'auto',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#fee2e2';
                    e.currentTarget.style.borderColor = '#dc2626';
                    e.currentTarget.style.color = '#dc2626';
                    e.currentTarget.style.transform = 'scale(1.1)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = '#fff';
                    e.currentTarget.style.borderColor = '#1d1d1d';
                    e.currentTarget.style.color = '#1d1d1d';
                    e.currentTarget.style.transform = 'scale(1)';
                  }}
                >
                  ×
                </button>
              )}
            </>
          ) : (
            <div style={{ 
              wordBreak: 'break-word', 
              width: '100%', 
              height: '100%',
              whiteSpace: 'pre-wrap',
              textAlign: data.textAlign || 'center',
              display: 'flex',
              alignItems: 'center',
              justifyContent: data.textAlign === 'left' ? 'flex-start' : data.textAlign === 'right' ? 'flex-end' : 'center',
              margin: 0,
              padding: 0
            }}>
              <span style={textSpanStyle}>{data.label}</span>
            </div>
          )
        )}
      </div>
    </>
  );
};

// nodeTypes будет определен внутри компонента для мемоизации

const elementPresets = {
  main: {
    background: '#fdcf67',
    color: '#000000',
    borderColor: '#1d1d1d',
    fontSize: '16px',
    width: 260,
    height: 64,
    isBold: false,
  },
  sub: {
    background: '#ffe8b2',
    color: '#000000',
    borderColor: '#000000',
    fontSize: '16px',
    width: 220,
    height: 52,
    isBold: false,
  },
  info: {
    background: '#ffffff',
    color: '#000000',
    borderColor: '#1d1d1d',
    fontSize: '16px',
    width: 260,
    height: 64,
    isBold: false,
  },
  description: {
    background: 'transparent',
    color: '#434348',
    borderColor: 'transparent',
    fontSize: '16px',
    width: 260,
    height: 64,
    isBold: false,
    fontFamily: 'ALS Sirius',
  },
  sectionTitle: {
    background: 'transparent',
    color: '#000000',
    borderColor: 'transparent',
    fontSize: '24px',
    width: 320,
    height: 72,
    isBold: false,
    fontFamily: 'ALS Sirius',
  },
  expandable: {
    background: 'transparent',
    color: '#000000',
    borderColor: '#000000',
    fontSize: '16px',
    width: EXP_ITEM_WIDTH + EXP_PADDING_X * 2, // Ширина внутренних блоков + padding слева и справа
    height: 84,
    isBold: false,
  },
};

const elementLibrary = [
  { category: 'Дисциплины', icon: BookOpen, items: [
    { name: 'Дисциплина', type: 'main' },
    { name: 'Раскрываемая тема', type: 'expandable' },
  ] },
  { category: 'Раздел/Тема', icon: Target, items: [
    { name: 'Раздел/Тема', type: 'sub' },
  ] },
  { category: 'Заголовки', icon: BookOpen, items: [
    { name: 'Заголовок', type: 'sectionTitle' },
  ] },
  { category: 'Описание', icon: AlertCircle, items: [
    { name: 'Текст', type: 'description' },
    { name: 'Текст с рамкой', type: 'info' },
  ] },
];

const colorThemes = [
  { name: 'Жёлтый', bg: '#fef3c7', color: '#78350f', border: '#fbbf24' },
  { name: 'Синий', bg: '#dbeafe', color: '#1e3a8a', border: '#3b82f6' },
  { name: 'Зелёный', bg: '#d1fae5', color: '#065f46', border: '#10b981' },
  { name: 'Розовый', bg: '#fce7f3', color: '#831843', border: '#ec4899' },
  { name: 'Фиолетовый', bg: '#ede9fe', color: '#5b21b6', border: '#8b5cf6' },
  { name: 'Оранжевый', bg: '#fed7aa', color: '#7c2d12', border: '#f97316' },
  { name: 'Индиго', bg: '#e0e7ff', color: '#3730a3', border: '#6366f1' },
  { name: 'Красный', bg: '#fee2e2', color: '#991b1b', border: '#ef4444' },
];

const fontSizes = ['10px', '11px', '12px', '13px', '14px', '16px', '18px', '20px', '24px', '28px', '32px'];

const textAligns = [
  { name: 'Слева', value: 'left' },
  { name: 'Центр', value: 'center' },
  { name: 'Справа', value: 'right' },
];

const edgeStyles = [
  { name: 'Пунктир', strokeDasharray: '5,5' },
  { name: 'Сплошная', strokeDasharray: '0' },
  { name: 'Точки', strokeDasharray: '2,4' },
  { name: 'Длинный пунктир', strokeDasharray: '10,5' },
];

function RoadmapConstructorInner() {
  const reactFlowWrapper = useRef(null);
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const [selectedNode, setSelectedNode] = useState(null);
  const [selectedEdge, setSelectedEdge] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedCategories, setExpandedCategories] = useState(['Дисциплины']);
  const [draggedItem, setDraggedItem] = useState(null);
  const [fileName, setFileName] = useState('Новая roadmap');
  const [isEditingFileName, setIsEditingFileName] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  
  const [history, setHistory] = useState([{ nodes: [], edges: [] }]);
  const [historyIndex, setHistoryIndex] = useState(0);
  const [isDataLoaded, setIsDataLoaded] = useState(false);
  const hasLoadedOnce = useRef(false);
  const [copiedNodes, setCopiedNodes] = useState([]);
  const lastMousePosition = useRef({ x: 0, y: 0 });
  const [showDescriptionEditor, setShowDescriptionEditor] = useState(false);
  const [descriptionData, setDescriptionData] = useState(null);
  const [isLeftPanelOpen, setIsLeftPanelOpen] = useState(true);
  const [isRightPanelOpen, setIsRightPanelOpen] = useState(true);
  
  const { getNodes, screenToFlowPosition, fitView, getViewport, setViewport } = useReactFlow();
  
  // Мемоизируем nodeTypes для React Flow
  const memoizedNodeTypes = React.useMemo(() => ({ roadmap: RoadmapNode }), []);

  // Получаем абсолютные координаты точки с учётом родителя
  const getAbsolutePosition = (node, point) => {
    if (!node.parentNode) {
      return point;
    }
    const all = getNodes();
    const parent = all.find(n => n.id === node.parentNode);
    if (!parent) return point;
    
    // Если нода имеет родителя, её позиция относительна к родителю
    // Нужно преобразовать относительные координаты в абсолютные
    return {
      x: parent.position.x + point.x,
      y: parent.position.y + point.y
    };
  };

  const isPointInsideNode = (node, point, isRelative = false) => {
    if (!node?.style) return false;
    const w = Number(node.style?.width) || 0;
    const h = Number(node.style?.height) || 0;
    
    let x = node.position.x;
    let y = node.position.y;
    
    // Если точка относительная, преобразуем в абсолютную
    if (isRelative && node.parentNode) {
      const all = getNodes();
      const parent = all.find(n => n.id === node.parentNode);
      if (parent) {
        x = parent.position.x + x;
        y = parent.position.y + y;
      }
    }
    
    return point.x >= x && point.x <= x + w && point.y >= y && point.y <= y + h;
  };

  const arrangeExpandableChildren = (parentId, draftNodes) => {
    const nodesList = draftNodes || getNodes();
    const parent = nodesList.find(n => n.id === parentId);
    if (!parent) return nodesList;
    
    const children = nodesList.filter(n => n.parentNode === parentId);
    
    // Сортируем дочерние ноды по их текущей y-позиции (для сохранения порядка перетаскивания)
    const sortedChildren = [...children].sort((a, b) => {
      // Получаем абсолютные координаты для правильной сортировки
      let aY = a.position?.y || 0;
      let bY = b.position?.y || 0;
      
      // Если ноды имеют родителя, учитываем позицию родителя
      if (a.parentNode === parentId) {
        aY = parent.position.y + aY;
      }
      if (b.parentNode === parentId) {
        bY = parent.position.y + bY;
      }
      
      return aY - bY;
    });
    
    const parentWidth = Number(parent.style?.width) || 172;
    // Учитываем padding слева и справа при расчете центра
    const availableWidth = parentWidth - (EXP_PADDING_X * 2);
    const centerX = Math.max(EXP_PADDING_X, EXP_PADDING_X + Math.floor((availableWidth - EXP_ITEM_WIDTH) / 2));
    const startY = EXP_PADDING_Y;
    
    const updated = nodesList.map(n => {
      if (n.parentNode !== parentId) return n;
      
      // Находим индекс в отсортированном списке
      const index = sortedChildren.findIndex(child => child.id === n.id);
      if (index === -1) return n;
      
      const y = startY + index * (EXP_ITEM_HEIGHT + EXP_GAP);
      
      return {
        ...n,
        style: { 
          ...n.style, 
          width: EXP_ITEM_WIDTH, 
          height: EXP_ITEM_HEIGHT,
          zIndex: 1 // Дочерние ноды должны быть ниже родителя
        },
        position: { x: centerX, y },
        // НЕ устанавливаем extent - это ограничивает перемещение
        draggable: true, // Явно разрешаем перемещение
      };
    });
    
    // Обновляем высоту родителя (учитываем padding сверху и снизу)
    // Формула: padding сверху + позиция последнего элемента + высота элемента + padding снизу
    const count = children.length;
    const newHeight = count > 0 
      ? EXP_PADDING_Y + (count - 1) * (EXP_ITEM_HEIGHT + EXP_GAP) + EXP_ITEM_HEIGHT + EXP_PADDING_Y
      : EXP_ITEM_HEIGHT + EXP_PADDING_Y * 2;
    
    const updated2 = updated.map(n => 
      n.id === parentId 
        ? { ...n, style: { ...n.style, height: newHeight } } 
        : n
    );
    
    return updated2;
  };

  const fileInputRef = useRef(null);

  const saveToHistory = useCallback((newNodes, newEdges) => {
    // Всегда сохраняем снэпшот, а не живые ссылки,
    // чтобы перемещения нод не мутировали прошлые состояния истории
    const cloneNodes = (nodes) =>
      (nodes || []).map((node) => ({
        ...node,
        position: node.position ? { ...node.position } : node.position,
        style: node.style ? { ...node.style } : node.style,
        data: node.data ? { ...node.data } : node.data,
      }));

    const cloneEdges = (edges) =>
      (edges || []).map((edge) => ({
        ...edge,
        style: edge.style ? { ...edge.style } : edge.style,
        data: edge.data ? { ...edge.data } : edge.data,
        markerEnd: edge.markerEnd ? { ...edge.markerEnd } : edge.markerEnd,
      }));

    const snapshotsEqual = (a, b) => {
      if (!a || !b) return false;
      // Быстрая проверка по длине
      if (a.nodes.length !== b.nodes.length || a.edges.length !== b.edges.length) return false;
      // Грубое, но надёжное сравнение содержимого
      return (
        JSON.stringify(a.nodes) === JSON.stringify(b.nodes) &&
        JSON.stringify(a.edges) === JSON.stringify(b.edges)
      );
    };

    setHistory((prev) => {
      const snappedNodes = cloneNodes(newNodes);
      const snappedEdges = cloneEdges(newEdges);
      const newSnapshot = { nodes: snappedNodes, edges: snappedEdges };

      const currentIndex = Math.min(historyIndex, prev.length - 1);
      const baseHistory = prev.slice(0, currentIndex + 1);
      const last = baseHistory[baseHistory.length - 1];

      // Если содержимое не изменилось по сравнению с последним шагом,
      // не добавляем дубликат, чтобы не требовалось два нажатия на "назад"
      if (last && snapshotsEqual(last, newSnapshot)) {
        return baseHistory;
      }

      const newHistory = [...baseHistory, newSnapshot];

      if (newHistory.length > 50) {
        newHistory.shift();
        return newHistory;
      }

      return newHistory;
    });

    setHistoryIndex((prev) => Math.min(prev + 1, 49));
  }, [historyIndex]);

  const undo = useCallback(() => {
    if (historyIndex > 0) {
      const newIndex = historyIndex - 1;
      setHistoryIndex(newIndex);
      const state = history[newIndex];
      setNodes(state.nodes);
      setEdges(state.edges);
    }
  }, [historyIndex, history, setNodes, setEdges]);

  const redo = useCallback(() => {
    if (historyIndex < history.length - 1) {
      const newIndex = historyIndex + 1;
      setHistoryIndex(newIndex);
      const state = history[newIndex];
      setNodes(state.nodes);
      setEdges(state.edges);
    }
  }, [historyIndex, history, setNodes, setEdges]);

  const exportToPDF = async () => {
    try {
      const nodes = getNodes();
      if (!nodes || nodes.length === 0) {
        alert('Добавьте элементы на карту перед экспортом');
        return;
      }
  
      // Снимаем выделение перед экспортом
      setSelectedNode(null);
      setSelectedEdge(null);
      
      // Даем время React обновить DOM
      await new Promise(resolve => setTimeout(resolve, 100));
  
      // Получаем границы всех узлов
      const nodesBounds = getRectOfNodes(nodes);
      
      // Увеличиваем padding для безопасности
      const padding = 50;
      const imageWidth = nodesBounds.width + padding * 2;
      const imageHeight = nodesBounds.height + padding * 2;
      
      // Получаем элемент viewport
      const viewportElement = reactFlowWrapper.current.querySelector('.react-flow__viewport');
      
      if (!viewportElement) {
        alert('Не найден элемент для экспорта');
        return;
      }
  
      // Скрываем хендлы, элементы управления и фон с точками
      const handleElements = document.querySelectorAll('.react-flow__handle');
      const controlsElement = document.querySelector('.react-flow__controls');
      const minimapElement = document.querySelector('.react-flow__minimap');
      const resizerElements = document.querySelectorAll('.react-flow__resize-control');
      const backgroundElement = document.querySelector('.react-flow__background'); // Фон с точками
      const attributionElement = document.querySelector('.react-flow__attribution');
      
      handleElements.forEach(el => el.style.display = 'none');
      resizerElements.forEach(el => el.style.display = 'none');
      if (controlsElement) controlsElement.style.display = 'none';
      if (minimapElement) minimapElement.style.display = 'none';
      if (backgroundElement) backgroundElement.style.display = 'none'; // Скрываем фон
      if (attributionElement) attributionElement.style.display = 'none'; // Скрываем водяной знак
  
      // Сохраняем оригинальную трансформацию
      const originalTransform = viewportElement.style.transform;
      
      // Применяем трансформацию для центрирования диаграммы
      viewportElement.style.transform = `translate(${-nodesBounds.x + padding}px, ${-nodesBounds.y + padding}px) scale(1)`;
  
      // Даем время браузеру применить стили
      await new Promise(resolve => setTimeout(resolve, 100));
  
      // Создаем изображение с уменьшенным pixelRatio для меньшего размера
      const dataUrl = await toPng(reactFlowWrapper.current.querySelector('.react-flow'), {
        backgroundColor: '#ffffff', // Белый фон
        width: imageWidth,
        height: imageHeight,
        style: {
          width: imageWidth + 'px',
          height: imageHeight + 'px',
        },
        pixelRatio: 1.5,
        cacheBust: true,
      });
  
      // Восстанавливаем оригинальное состояние
      viewportElement.style.transform = originalTransform;
      handleElements.forEach(el => el.style.display = '');
      resizerElements.forEach(el => el.style.display = '');
      if (controlsElement) controlsElement.style.display = '';
      if (minimapElement) minimapElement.style.display = '';
      if (backgroundElement) backgroundElement.style.display = ''; // Показываем фон обратно
      if (attributionElement) attributionElement.style.display = '';
  
      // Создаем PDF
      const pdf = new jsPDF({
        orientation: imageWidth > imageHeight ? 'landscape' : 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true,
      });
  
      const a4Width = imageWidth > imageHeight ? 297 : 210;
      const a4Height = imageWidth > imageHeight ? 210 : 297;
  
      const img = new Image();
      img.src = dataUrl;
  
      await new Promise(resolve => {
        img.onload = resolve;
      });
  
      const imgRatio = img.width / img.height;
      const pageRatio = a4Width / a4Height;
  
      let pdfWidth, pdfHeight;
  
      const margin = 10;
      if (imgRatio > pageRatio) {
        pdfWidth = a4Width - margin * 2;
        pdfHeight = (a4Width - margin * 2) / imgRatio;
      } else {
        pdfHeight = a4Height - margin * 2;
        pdfWidth = (a4Height - margin * 2) * imgRatio;
      }
  
      // Центрируем на странице
      const x = (a4Width - pdfWidth) / 2;
      const y = (a4Height - pdfHeight) / 2;
  
      pdf.addImage(dataUrl, 'JPEG', x, y, pdfWidth, pdfHeight, undefined, 'MEDIUM');
      pdf.save(`${fileName}.pdf`);
  
    } catch (error) {
      alert('Произошла ошибка при экспорте PDF');
      
      // Восстанавливаем элементы в случае ошибки
      const handleElements = document.querySelectorAll('.react-flow__handle');
      const controlsElement = document.querySelector('.react-flow__controls');
      const minimapElement = document.querySelector('.react-flow__minimap');
      const resizerElements = document.querySelectorAll('.react-flow__resize-control');
      const backgroundElement = document.querySelector('.react-flow__background');
      const attributionElement = document.querySelector('.react-flow__attribution');
      
      handleElements.forEach(el => el.style.display = '');
      resizerElements.forEach(el => el.style.display = '');
      if (controlsElement) controlsElement.style.display = '';
      if (minimapElement) minimapElement.style.display = '';
      if (backgroundElement) backgroundElement.style.display = '';
      if (attributionElement) attributionElement.style.display = '';
    }
  };
  const exportToJSON = () => {
    const roadmapData = {
      nodes,
      edges,
      fileName,
      version: '1.0',
      timestamp: new Date().toISOString(),
    };
    
    const blob = new Blob([JSON.stringify(roadmapData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${fileName}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const importFromJSON = (event) => {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target.result);
        setNodes(data.nodes || []);
        setEdges(data.edges || []);
        setFileName(data.fileName || 'Загруженная roadmap');
        saveToHistory(data.nodes || [], data.edges || []);
        setSelectedNode(null);
        setSelectedEdge(null);
      } catch (error) {
        alert('Ошибка при загрузке файла. Проверьте формат файла.');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  };

  const onConnect = useCallback(
    (params) => {
      const newEdge = {
        ...params,
        type: 'smoothstep',
        animated: false,
        style: { stroke: '#3b82f6', strokeWidth: 2, strokeDasharray: '5,5' },
        markerEnd: { type: MarkerType.ArrowClosed, color: '#3b82f6' },
        pathOptions: { borderRadius: 12 },
        data: {
          originalStroke: '#3b82f6',
          originalStrokeWidth: 2,
          hasArrow: true,
        },
      };
      setEdges((eds) => {
        const newEdges = addEdge(newEdge, eds);
        saveToHistory(nodes, newEdges);
        return newEdges;
      });
    },
    [setEdges, nodes, saveToHistory]
  );

  const onDragStart = (event, item) => {
    setDraggedItem(item);
    event.dataTransfer.effectAllowed = 'move';
  };

  const onDragOver = (event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  };

  const onDrop = useCallback(
    (event) => {
      event.preventDefault();
      
      if (!draggedItem) return;

      const preset = elementPresets[draggedItem.type] || elementPresets.main;
      
      // Используем screenToFlowPosition для преобразования координат
      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });
      
      // Центрируем узел относительно точки клика
      position.x -= preset.width / 2;
      position.y -= preset.height / 2;
      
      // Центр ноды для проверки попадания в блок
      const centerPoint = { x: position.x + preset.width / 2, y: position.y + preset.height / 2 };
      
      // Если опускаем на раскрываемый контейнер — вкладываем внутрь
      let parentForNew = null;
      const currentNodes = getNodes();
      for (const n of currentNodes) {
        if (n.data?.blockType === 'expandable' && isPointInsideNode(n, centerPoint)) {
          parentForNew = n;
          break;
        }
      }

      const newNode = {
        id: `${Date.now()}`,
        type: 'roadmap',
        data: { 
          label: draggedItem.name,
          blockType: draggedItem.type || 'main',
          background: preset.background,
          color: preset.color,
          borderColor: preset.borderColor,
          fontSize: preset.fontSize,
          isBold: preset.isBold,
          isItalic: false,
          isUnderline: false,
          fontFamily: preset.fontFamily || 'ALS Sirius',
          borderRadius: '8px',
          textAlign: 'center',
          isExpanded: false,
        },
        position,
        style: { 
          width: preset.width, 
          height: draggedItem.type === 'expandable' ? EXP_ITEM_HEIGHT + EXP_PADDING_Y : preset.height 
        },
      };

      // Формируем новые узлы на основе текущего состояния,
      // чтобы избежать побочных эффектов внутри setNodes (важно для StrictMode)
      let newNodes = [...currentNodes, newNode];
      if (parentForNew) {
        // Вставляем как ребёнка
        const childrenCount = newNodes.filter(n => n.parentNode === parentForNew.id).length;
        const isFirstChild = childrenCount === 1;
        const shouldExpand = isFirstChild || parentForNew.data?.isExpanded || false;
        
        newNodes = newNodes.map(n => {
          // Обновляем родительский блок, если это первый дочерний элемент
          if (n.id === parentForNew.id && isFirstChild) {
            const childrenCount = newNodes.filter(n => n.parentNode === parentForNew.id).length;
            const newHeight = EXP_PADDING_Y + (childrenCount - 1) * (EXP_ITEM_HEIGHT + EXP_GAP) + EXP_ITEM_HEIGHT + EXP_PADDING_Y;
            return {
              ...n,
              data: { ...n.data, isExpanded: true },
              style: { ...n.style, height: newHeight }
            };
          }
          
          // Обновляем новый дочерний элемент
          if (n.id === newNode.id) {
            const parentIsExpanded = isFirstChild || parentForNew.data?.isExpanded || false;
            return { 
              ...n, 
              parentNode: parentForNew.id,
              style: { ...n.style, width: EXP_ITEM_WIDTH, height: EXP_ITEM_HEIGHT },
              position: { x: 0, y: 0 }, // Позиция будет пересчитана в arrangeExpandableChildren
              hidden: !parentIsExpanded // Показываем, если родитель раскрыт
            };
          }
          
          // Обновляем hidden для всех существующих дочерних нод родителя
          if (n.parentNode === parentForNew.id && n.id !== newNode.id) {
            const parentIsExpanded = isFirstChild || parentForNew.data?.isExpanded || false;
            return { ...n, hidden: !parentIsExpanded };
          }
          
          return n;
        });
        
        // Обновляем позиции дочерних элементов после всех изменений
        newNodes = arrangeExpandableChildren(parentForNew.id, newNodes);
      }

      setNodes(newNodes);
      saveToHistory(newNodes, edges);
      setDraggedItem(null);
    },
    [draggedItem, setNodes, edges, screenToFlowPosition, saveToHistory, getNodes]
  );

  const onNodeClick = useCallback((event, node) => {
    // Проверяем, не кликнули ли мы по кнопке закрытия expandable блока
    const target = event.target;
    if (target && (target.tagName === 'BUTTON' || target.closest('button'))) {
      // Если клик по кнопке, не выделяем ноду
      return;
    }
    // Всегда разрешаем клик по любой ноде, включая дочерние
    event.stopPropagation();
    setSelectedNode(node);
    setSelectedEdge(null);
  }, []);

  const onNodeDrag = useCallback((event, node) => {
    // Отслеживаем перемещение в реальном времени
    // Это позволяет правильно определять попадание в блок
  }, []);

  const onNodeDragStop = useCallback((event, node) => {
    const all = getNodes();
    const expandables = all.filter(n => n.data?.blockType === 'expandable' && n.id !== node.id);
    let didSave = false;

    // Получаем абсолютные координаты центра ноды
    let centerPoint = { 
      x: node.position.x + (Number(node.style?.width) || 0) / 2, 
      y: node.position.y + (Number(node.style?.height) || 0) / 2 
    };
    
    // Если нода имеет родителя, преобразуем относительные координаты в абсолютные
    if (node.parentNode) {
      const parent = all.find(n => n.id === node.parentNode);
      if (parent) {
        centerPoint = {
          x: parent.position.x + centerPoint.x,
          y: parent.position.y + centerPoint.y
        };
      }
    }
    
    // Проверяем, вытащили ли мы ноду из блока (это главный способ удаления из блока)
    const currentParent = node.parentNode ? all.find(n => n.id === node.parentNode) : null;
    
    if (currentParent) {
      // Проверяем, осталась ли нода внутри родителя
      const stillInside = isPointInsideNode(currentParent, centerPoint);
      
      if (!stillInside) {
        // Вытащили из блока перетаскиванием - вынимаем
        setNodes((nds) => {
          const parentId = node.parentNode;
          const originalPreset = elementPresets[node.data?.blockType || 'main'] || elementPresets.main;
          
          // Преобразуем центр в позицию левого верхнего угла
          const absolutePosition = {
            x: centerPoint.x - (originalPreset.width || 260) / 2,
            y: centerPoint.y - (originalPreset.height || 64) / 2
          };
          
          let updated = nds.map(n => {
            if (n.id === node.id) {
              return { 
                ...n, 
                parentNode: undefined,
                position: absolutePosition,
                style: { 
                  ...n.style, 
                  width: originalPreset.width || 260,
                  height: originalPreset.height || 64
                },
                draggable: true
              };
            }
            return n;
          });
          
          // Пересчитываем высоту родителя
          if (parentId) {
            updated = arrangeExpandableChildren(parentId, updated);
          }
          
          saveToHistory(updated, edges);
          didSave = true;
          return updated;
        });
        return;
      }
    }
    
    // Ищем, в какой expandable блок попадает центр ноды (используем абсолютные координаты)
    const target = expandables.find(p => isPointInsideNode(p, centerPoint));
    
    if (target) {
      // Вкладываем в блок
      if (node.data?.blockType === 'expandable') return; // не вкладываем контейнер в контейнер
      
      setNodes((nds) => {
        const childrenCount = nds.filter(n => n.parentNode === target.id && n.id !== node.id).length;
        const isFirstChild = childrenCount === 0;
        
        let updated = nds.map(n => {
          if (n.id === node.id) {
            // Вычисляем относительную позицию внутри родителя
            const relativeX = centerPoint.x - target.position.x;
            const relativeY = centerPoint.y - target.position.y;
            
            // Ограничиваем позицию в пределах родителя
            const centerX = Math.max(0, Math.floor((target.style?.width || 172) - EXP_ITEM_WIDTH) / 2);
            const clampedY = Math.max(0, relativeY - EXP_ITEM_HEIGHT / 2);
            
            return { 
              ...n, 
              parentNode: target.id,
              style: { ...n.style, width: EXP_ITEM_WIDTH, height: EXP_ITEM_HEIGHT },
              position: { 
                x: centerX,
                y: clampedY
              },
              draggable: true, // Явно разрешаем перемещение
              hidden: !target.data?.isExpanded // Скрываем, если родитель свернут
            };
          }
          
          // Автоматически раскрываем блок при добавлении первого дочернего элемента
          if (n.id === target.id && isFirstChild) {
            const totalChildrenCount = nds.filter(n => n.parentNode === target.id).length + 1;
            const newHeight = EXP_PADDING_Y + (totalChildrenCount - 1) * (EXP_ITEM_HEIGHT + EXP_GAP) + EXP_ITEM_HEIGHT + EXP_PADDING_Y;
            return {
              ...n,
              data: { ...n.data, isExpanded: true },
              style: { ...n.style, height: newHeight }
            };
          }
          
          // Обновляем hidden для всех дочерних нод родителя
          if (n.parentNode === target.id) {
            // Если родитель раскрывается, показываем дочерние элементы
            const parentIsExpanded = isFirstChild || target.data?.isExpanded || false;
            return { ...n, hidden: !parentIsExpanded };
          }
          
          return n;
        });
        
        // Пересчитываем позиции всех дочерних нод после раскрытия
        updated = arrangeExpandableChildren(target.id, updated);
        saveToHistory(updated, edges);
        didSave = true;
        return updated;
      });
    } else if (node.parentNode) {
      // Перестановка внутри блока - пересчитываем позиции
      setNodes((nds) => {
        const parentId = node.parentNode;
        const updated = arrangeExpandableChildren(parentId, nds);
        saveToHistory(updated, edges);
        didSave = true;
        return updated;
      });
    }

    // Если нода просто была передвинута по флоу (без смены родителя),
    // тоже сохраняем состояние в историю, чтобы шаг назад работал сразу
    if (!didSave) {
      const latestNodes = getNodes();
      saveToHistory(latestNodes, edges);
    }
  }, [getNodes, setNodes, saveToHistory, edges]);

  const onEdgeClick = useCallback((event, edge) => {
    setSelectedEdge(edge);
    setSelectedNode(null);
    
    setEdges((eds) =>
      eds.map((e) => {
        if (e.id === edge.id) {
          // Сохраняем оригинальные значения если их еще нет (для старых стрелок)
          const currentStroke = e.style?.stroke || '#3b82f6';
          const currentStrokeWidth = e.style?.strokeWidth || 2;
          
          // Если оригинальных значений нет, сохраняем текущие (для старых стрелок без data)
          const originalStroke = e.data?.originalStroke || currentStroke;
          const originalStrokeWidth = e.data?.originalStrokeWidth || currentStrokeWidth;
          
          return {
            ...e,
            data: {
              ...e.data,
              originalStroke,
              originalStrokeWidth,
            },
            style: {
              ...e.style,
              stroke: '#8b5cf6',
              strokeWidth: Math.max(originalStrokeWidth + 1, 3),
            },
            markerEnd: e.data?.hasArrow === false ? undefined : {
              ...e.markerEnd,
              type: MarkerType.ArrowClosed,
              color: '#8b5cf6',
            }
          };
        } else {
          // Возвращаем невыделенные стрелки к их оригинальным стилям
          const originalStroke = e.data?.originalStroke || e.style?.stroke || '#3b82f6';
          const originalStrokeWidth = e.data?.originalStrokeWidth || e.style?.strokeWidth || 2;
          
          return {
            ...e,
            style: {
              ...e.style,
              stroke: originalStroke,
              strokeWidth: originalStrokeWidth,
            },
            markerEnd: e.data?.hasArrow === false ? undefined : {
              ...e.markerEnd,
              type: MarkerType.ArrowClosed,
              color: originalStroke,
            }
          };
        }
      })
    );
  }, [setEdges]);

  const onPaneClick = useCallback((event) => {
    setSelectedNode(null);
    setSelectedEdge(null);
    // Возвращаем все стрелки к их оригинальным стилям
    setEdges((eds) =>
      eds.map((e) => {
        const originalStroke = e.data?.originalStroke || e.style?.stroke || '#3b82f6';
        const originalStrokeWidth = e.data?.originalStrokeWidth || e.style?.strokeWidth || 2;
        
        return {
          ...e,
          style: {
            ...e.style,
            stroke: originalStroke,
            strokeWidth: originalStrokeWidth,
          },
          markerEnd: e.data?.hasArrow === false ? undefined : {
            ...e.markerEnd,
            type: MarkerType.ArrowClosed,
            color: originalStroke,
          }
        };
      })
    );
  }, [setEdges]);

  const updateNodeLabel = useCallback((nodeId, newLabel) => {
    setNodes((nds) => {
      const newNodes = nds.map((node) => {
        if (node.id !== nodeId) return node;
        const nextData = { ...node.data, label: newLabel };
        // Для expandable блоков высота рассчитывается на основе дочерних нод, а не label
        return { ...node, data: nextData };
      });
      saveToHistory(newNodes, edges);
      return newNodes;
    });
  }, [setNodes, edges, saveToHistory]);

  const updateNodeStyle = (property, value) => {
    const allNodes = getNodes();
    const selectedNodes = allNodes.filter(n => n.selected);
    const nodesToUpdate = selectedNodes.length > 0 ? selectedNodes : (selectedNode ? [selectedNode] : []);
    
    if (nodesToUpdate.length === 0) return;
    
    setNodes((nds) => {
      const newNodes = nds.map((node) => {
        const isSelected = nodesToUpdate.some(n => n.id === node.id);
        if (isSelected) {
          return { ...node, data: { ...node.data, [property]: value } };
        }
        return node;
      });
      saveToHistory(newNodes, edges);
      return newNodes;
    });
    
    // Обновляем selectedNode если он есть
    if (selectedNode && nodesToUpdate.some(n => n.id === selectedNode.id)) {
    setSelectedNode(prev => ({ ...prev, data: { ...prev.data, [property]: value } }));
    }
  };

  const openDescriptionEditor = () => {
    const allNodes = getNodes();
    const selectedNodes = allNodes.filter(n => n.selected);
    const nodeToEdit = selectedNodes.length > 0 ? selectedNodes[0] : selectedNode;
    
    if (!nodeToEdit) return;
    
    // Загружаем существующие данные описания или создаем структуру по умолчанию
    const existingDescription = nodeToEdit.data?.description || {
      descriptionText: '',
      status: '',
      sections: {
        whatToKnow: {
          label: 'Что нужно знать?',
          color: '#fdcf67',
          items: []
        },
        whereUseful: {
          label: 'Где пригодится?',
          color: '#64f264',
          items: []
        },
        usefulSources: {
          label: 'Полезные источники',
          color: '#6780fd',
          tags: []
        }
      }
    };
    
    setDescriptionData({
      nodeId: nodeToEdit.id,
      nodeLabel: nodeToEdit.data?.label || '', // Сохраняем название блока для отображения
      ...existingDescription
    });
    setShowDescriptionEditor(true);
  };

  const closeDescriptionEditor = () => {
    setShowDescriptionEditor(false);
    setDescriptionData(null);
  };

  const saveDescription = () => {
    if (!descriptionData || !descriptionData.nodeId) return;
    
    setNodes((nds) => {
      const newNodes = nds.map((node) => {
        if (node.id === descriptionData.nodeId) {
          const { nodeId, nodeLabel, ...descriptionToSave } = descriptionData;
          return { 
            ...node, 
            data: { 
              ...node.data, 
              description: descriptionToSave 
            } 
          };
        }
        return node;
      });
      saveToHistory(newNodes, edges);
      return newNodes;
    });
    
    // Обновляем selectedNode если он есть
    if (selectedNode && selectedNode.id === descriptionData.nodeId) {
      const { nodeId, nodeLabel, ...descriptionToSave } = descriptionData;
      setSelectedNode(prev => ({ 
        ...prev, 
        data: { 
          ...prev.data, 
          description: descriptionToSave 
        } 
      }));
    }
    
    setShowDescriptionEditor(false);
    setDescriptionData(null);
  };

  const copyNode = useCallback(() => {
    const allNodes = getNodes();
    // Получаем все выделенные узлы (через selected или через selectedNode)
    const selectedNodes = allNodes.filter(n => n.selected);
    
    // Если нет выделенных через selection, используем selectedNode
    const nodesToCopy = selectedNodes.length > 0 ? selectedNodes : (selectedNode ? [selectedNode] : []);
    
    if (nodesToCopy.length > 0) {
      // Создаем глубокие копии всех узлов
      const nodesCopy = nodesToCopy.map(node => ({
        ...node,
        data: { ...node.data },
        style: { ...node.style },
      }));
      setCopiedNodes(nodesCopy);
    }
  }, [selectedNode, getNodes]);

  const pasteNode = useCallback((event, useCenter = false) => {
    if (copiedNodes.length === 0) return;
    
    // Получаем позицию курсора (если event передан) или используем последнюю позицию мыши
    let pastePosition;
    if (useCenter) {
      // Если вставка через кнопку, используем центр viewport
      const wrapper = reactFlowWrapper.current;
      if (wrapper) {
        const rect = wrapper.getBoundingClientRect();
        const centerX = rect.width / 2;
        const centerY = rect.height / 2;
        pastePosition = screenToFlowPosition({
          x: rect.left + centerX,
          y: rect.top + centerY,
        });
      } else {
        // Fallback: используем центр координат
        pastePosition = { x: 0, y: 0 };
      }
    } else if (event && event.clientX !== undefined && event.clientY !== undefined) {
      pastePosition = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });
    } else {
      // Если event не передан (например, при Ctrl+V), используем последнюю позицию мыши
      pastePosition = screenToFlowPosition({
        x: lastMousePosition.current.x,
        y: lastMousePosition.current.y,
      });
    }
    
    // Вычисляем смещение от первого узла для сохранения относительных позиций
    const firstNodePosition = copiedNodes[0]?.position || { x: 0, y: 0 };
    const offsetX = pastePosition.x - firstNodePosition.x;
    const offsetY = pastePosition.y - firstNodePosition.y;
    
    // Создаем новые узлы на основе скопированных
    const newNodes = copiedNodes.map((copiedNode, index) => {
      const newId = `${Date.now()}-${index}`;
      const newPosition = {
        x: (copiedNode.position?.x || 0) + offsetX,
        y: (copiedNode.position?.y || 0) + offsetY,
      };
      
      return {
        ...copiedNode,
        id: newId,
        position: newPosition,
        selected: false, // Сначала снимаем выделение
        data: {
          ...copiedNode.data,
          onLabelChange: updateNodeLabel,
          onToggleExpand: copiedNode.data?.onToggleExpand,
        },
        // Убираем parentNode при вставке, чтобы не создавать конфликты
        parentNode: undefined,
      };
    });
    
    // Снимаем выделение со всех существующих узлов и выделяем только новые
    setNodes((nds) => {
      // Снимаем выделение со всех существующих узлов
      const updatedNodes = nds.map(n => ({ ...n, selected: false }));
      
      // Добавляем новые узлы с выделением
      const nodesWithSelection = newNodes.map(n => ({ ...n, selected: true }));
      
      const allNewNodes = [...updatedNodes, ...nodesWithSelection];
      saveToHistory(allNewNodes, edges);
      return allNewNodes;
    });
    
    // Убираем выделение с selectedNode, чтобы выделить только новые узлы через React Flow
    setSelectedNode(null);
  }, [copiedNodes, getNodes, setNodes, edges, saveToHistory, updateNodeLabel, screenToFlowPosition, getViewport]);

  // Обработчик клика на панель с поддержкой вставки
  const onPaneClickWithPaste = useCallback((event) => {
    setSelectedNode(null);
    setSelectedEdge(null);
    // Возвращаем все стрелки к их оригинальным стилям
    setEdges((eds) =>
      eds.map((e) => {
        const originalStroke = e.data?.originalStroke || e.style?.stroke || '#3b82f6';
        const originalStrokeWidth = e.data?.originalStrokeWidth || e.style?.strokeWidth || 2;
        
        return {
          ...e,
          style: {
            ...e.style,
            stroke: originalStroke,
            strokeWidth: originalStrokeWidth,
          },
          markerEnd: e.data?.hasArrow === false ? undefined : {
            ...e.markerEnd,
            type: MarkerType.ArrowClosed,
            color: originalStroke,
          }
        };
      })
    );
    
    // Если есть скопированные узлы и клик правой кнопкой мыши, вставляем в позицию курсора
    if (copiedNodes.length > 0 && event && event.button === 2) {
      event.preventDefault();
      pasteNode(event);
    }
  }, [setEdges, copiedNodes, pasteNode]);

  // Обработчики горячих клавиш
  React.useEffect(() => {
    const handleKeyDown = (e) => {
      // Предотвращаем обработку, если пользователь редактирует текст
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
        return;
      }
      
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        undo();
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.key === 'z' && e.shiftKey))) {
        e.preventDefault();
        redo();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault();
        exportToJSON();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'c') {
        e.preventDefault();
        copyNode();
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'v') {
        e.preventDefault();
        // Получаем позицию мыши из события
        pasteNode(e);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo, copyNode, pasteNode, exportToJSON]);

  const toggleNodeStyle = useCallback((property) => {
    setNodes((nds) => {
      // Получаем выделенные узлы из текущего состояния
      const selectedNodes = nds.filter(n => n.selected);
      const nodesToUpdate = selectedNodes.length > 0 ? selectedNodes : (selectedNode ? nds.filter(n => n.id === selectedNode.id) : []);
      
      if (nodesToUpdate.length === 0) return nds;
      
      // Определяем новое значение: если все имеют true, ставим false, иначе true
      const allHaveTrue = nodesToUpdate.every(n => {
        const value = n.data?.[property];
        return value === true || value === 'true';
      });
      const newValue = !allHaveTrue;
      // Убеждаемся, что значение boolean
      const booleanValue = newValue === true;
      
      const nodeIdsToUpdate = new Set(nodesToUpdate.map(n => n.id));
      
      // Применяем изменение ко всем выделенным узлам
      const newNodes = nds.map((node) => {
        if (nodeIdsToUpdate.has(node.id)) {
          // Создаем новый объект узла
          const newData = { ...node.data };
          newData[property] = booleanValue;
          return { 
            ...node, 
            data: newData
          };
        }
        return node;
      });
      
      // Обновляем selectedNode если он есть (асинхронно, чтобы не блокировать UI)
      if (selectedNode && nodeIdsToUpdate.has(selectedNode.id)) {
        startTransition(() => {
          setSelectedNode(prev => ({ ...prev, data: { ...prev.data, [property]: booleanValue } }));
        });
      }
      
      // Сохраняем в историю асинхронно, чтобы не блокировать UI
      startTransition(() => {
        saveToHistory(newNodes, edges);
      });
      
      return newNodes;
    });
  }, [selectedNode, edges, saveToHistory]);

  const updateEdgeStyle = (property, value) => {
    if (!selectedEdge) return;
    setEdges((eds) => {
      const newEdges = eds.map((edge) => {
        if (edge.id === selectedEdge.id) {
          let newStyle = { ...edge.style, [property]: value };
          let newMarkerEnd = edge.markerEnd || { type: MarkerType.ArrowClosed };
          
          // Если меняем цвет, обновляем и markerEnd и сохраняем как оригинальный
          if (property === 'stroke') {
            // Сохраняем новый цвет как оригинальный
            const originalStroke = value;
            const originalStrokeWidth = edge.data?.originalStrokeWidth || (edge.style?.strokeWidth && edge.style.strokeWidth > 3 ? edge.style.strokeWidth - 1 : edge.style?.strokeWidth) || 2;
            
            if (edge.data?.hasArrow !== false) {
              newMarkerEnd = { 
                ...newMarkerEnd, 
                type: MarkerType.ArrowClosed,
                color: value,
              };
            } else {
              newMarkerEnd = undefined;
            }
            
            // Применяем новый цвет к линии и маркеру сразу
            // Если стрелка выделена, показываем новый цвет, но немного ярче/толще для выделения
            newStyle.stroke = value;
            newStyle.strokeWidth = Math.max(originalStrokeWidth + 1, 3); // Выделение чуть толще
            
            const updatedEdge = {
              ...edge,
              data: {
                ...edge.data,
                originalStroke,
                originalStrokeWidth,
              },
              style: newStyle,
              markerEnd: newMarkerEnd,
            };
            
            // Обновляем selectedEdge сразу
            setSelectedEdge(updatedEdge);
            
            return updatedEdge;
          }
          
          // Если меняем толщину, сохраняем как оригинальную и обновляем маркер
          if (property === 'strokeWidth') {
            const originalStroke = edge.data?.originalStroke || edge.style?.stroke || '#3b82f6';
            const originalStrokeWidth = value;
            
            if (edge.data?.hasArrow !== false) {
              newMarkerEnd = { 
                ...newMarkerEnd, 
                type: MarkerType.ArrowClosed,
                color: newMarkerEnd?.color || originalStroke,
              };
            } else {
              newMarkerEnd = undefined;
            }
            
            // Применяем новую толщину сразу
            // Если стрелка выделена, делаем её чуть толще для выделения
            newStyle.strokeWidth = Math.max(value + 1, 3);
            
            const updatedEdge = {
              ...edge,
              data: {
                ...edge.data,
                originalStroke,
                originalStrokeWidth,
              },
              style: newStyle,
              markerEnd: newMarkerEnd,
            };
            
            // Обновляем selectedEdge сразу
            setSelectedEdge(updatedEdge);
            
            return updatedEdge;
          }
          
          // Для других свойств просто обновляем стиль
          const updatedEdge = { ...edge, style: newStyle };
          setSelectedEdge(updatedEdge);
          return updatedEdge;
        }
        return edge;
      });
      
      saveToHistory(nodes, newEdges);
      return newEdges;
    });
  };

  const updateEdgeArrow = (hasArrow) => {
    if (!selectedEdge) return;
    setEdges((eds) => {
      const newEdges = eds.map((edge) => {
        if (edge.id === selectedEdge.id) {
          const originalStroke = edge.data?.originalStroke || edge.style?.stroke || '#3b82f6';
          const originalStrokeWidth = edge.data?.originalStrokeWidth || edge.style?.strokeWidth || 2;
          const updated = {
            ...edge,
            data: {
              ...edge.data,
              hasArrow,
              originalStroke,
              originalStrokeWidth,
            },
            markerEnd: hasArrow ? { type: MarkerType.ArrowClosed, color: originalStroke } : undefined,
          };
          return updated;
        }
        return edge;
      });
      saveToHistory(nodes, newEdges);
      return newEdges;
    });
    setSelectedEdge((prev) => {
      if (!prev) return prev;
      const color = prev.style?.stroke || '#3b82f6';
      return {
        ...prev,
        data: { ...prev.data, hasArrow },
        markerEnd: hasArrow ? { type: MarkerType.ArrowClosed, color } : undefined,
      };
    });
  };

  const updateEdgeType = (newType) => {
    if (!selectedEdge) return;
    setEdges((eds) => {
      const newEdges = eds.map((edge) => {
        if (edge.id !== selectedEdge.id) return edge;
        const updated = { ...edge, type: newType };
        if (newType === 'smoothstep') {
          updated.pathOptions = { borderRadius: edge.pathOptions?.borderRadius ?? 12 };
        } else {
          delete updated.pathOptions;
        }
        return updated;
      });
      saveToHistory(nodes, newEdges);
      return newEdges;
    });
    setSelectedEdge((prev) => {
      if (!prev) return prev;
      const next = { ...prev, type: newType };
      if (newType === 'smoothstep') {
        next.pathOptions = { borderRadius: prev.pathOptions?.borderRadius ?? 12 };
      } else {
        if (next.pathOptions) delete next.pathOptions;
      }
      return next;
    });
  };

  const deleteNode = () => {
    const allNodes = getNodes();
    const selectedNodes = allNodes.filter(n => n.selected);
    const nodesToDelete = selectedNodes.length > 0 ? selectedNodes : (selectedNode ? [selectedNode] : []);
    
    if (nodesToDelete.length === 0) return;
    
    // Удаляем все выделенные узлы
    const nodeIdsToDelete = nodesToDelete.map(n => n.id);
    
    if (nodeIdsToDelete.length > 0) {
      try {
        // Собираем все узлы для удаления
        const allNodesForDeletion = getNodes();
        const nodesToDeleteSet = new Set(nodeIdsToDelete);
        
        // Находим все дочерние узлы рекурсивно для всех выделенных узлов
        const findChildren = (parentId) => {
          allNodesForDeletion.forEach(node => {
            if (node.parentNode === parentId) {
              nodesToDeleteSet.add(node.id);
              findChildren(node.id);
            }
          });
        };
        nodeIdsToDelete.forEach(id => findChildren(id));
        
        // Удаляем узлы и связи в одном обновлении, предварительно убрав все ссылки на parentNode
        setNodes((nds) => {
          try {
            // Создаем новый массив узлов, убирая parentNode ссылки и удаляя узлы
            const newNodes = [];
            
            for (const node of nds) {
              // Пропускаем узлы, которые нужно удалить
              if (nodesToDeleteSet.has(node.id)) {
                continue;
              }
              
              // Если узел ссылается на удаляемого родителя, убираем parentNode
              if (node.parentNode && nodesToDeleteSet.has(node.parentNode)) {
                newNodes.push({ ...node, parentNode: undefined });
              } else {
                newNodes.push(node);
              }
            }
            
            const newEdges = edges.filter((edge) => 
              !nodesToDeleteSet.has(edge.source) && !nodesToDeleteSet.has(edge.target)
            );
            
            setEdges(newEdges);
            saveToHistory(newNodes, newEdges);
            return newNodes;
          } catch (error) {
            return nds;
          }
        });
        
        setSelectedNode(null);
      } catch (error) {
        setSelectedNode(null);
      }
    }
  };


  const deleteEdge = () => {
    if (selectedEdge) {
      setEdges((eds) => {
        const newEdges = eds.filter((edge) => edge.id !== selectedEdge.id);
        saveToHistory(nodes, newEdges);
        return newEdges;
      });
      setSelectedEdge(null);
    }
  };

  const toggleCategory = (category) => {
    setExpandedCategories(prev =>
      prev.includes(category) ? prev.filter(c => c !== category) : [...prev, category]
    );
  };

  // Функция сохранения в localStorage
  const saveToLocalStorage = useCallback((nodesToSave, edgesToSave, fileNameToSave) => {
    try {
      const nodesData = nodesToSave || nodes;
      const edgesData = edgesToSave || edges;
      const fileNameData = fileNameToSave || fileName;
      
      const saveData = {
        nodes: nodesData,
        edges: edgesData,
        fileName: fileNameData,
        timestamp: new Date().toISOString(),
      };
      
      localStorage.setItem('roadmap-autosave', JSON.stringify(saveData));
    } catch (error) {
      // Ошибка сохранения игнорируется
    }
  }, [nodes, edges, fileName]);

  // Автосохранение при изменении данных (только после загрузки, чтобы не перезаписывать загруженные данные)
  React.useEffect(() => {
    if (!isDataLoaded) return; // Не сохраняем до загрузки данных
    saveToLocalStorage();
  }, [nodes, edges, fileName, saveToLocalStorage, isDataLoaded]);

  // Сохранение перед обновлением/закрытием страницы
  React.useEffect(() => {
    if (!isDataLoaded) return; // Не сохраняем до загрузки данных
    
    const handleBeforeUnload = () => {
      // Сохраняем текущее состояние перед закрытием
      // Используем синхронное сохранение для beforeunload
      try {
        const saveData = {
          nodes: getNodes(),
          edges: edges,
          fileName: fileName,
          timestamp: new Date().toISOString(),
        };
        localStorage.setItem('roadmap-autosave', JSON.stringify(saveData));
      } catch (error) {
        // Ошибка сохранения игнорируется
      }
    };

    const handleVisibilityChange = () => {
      // Сохраняем при скрытии страницы (переключение вкладок)
      if (document.visibilityState === 'hidden') {
        saveToLocalStorage();
      }
    };

    // Используем capture фазу для beforeunload, чтобы избежать passive event listener ошибки
    window.addEventListener('beforeunload', handleBeforeUnload, { capture: true });
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload, { capture: true });
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [nodes, edges, fileName, saveToLocalStorage, isDataLoaded, getNodes]);

  // Загрузка сохраненных данных при монтировании (выполняется только один раз)
  React.useEffect(() => {
    if (hasLoadedOnce.current) return; // Предотвращаем двойной вызов в StrictMode
    hasLoadedOnce.current = true;
    
    const saved = localStorage.getItem('roadmap-autosave');
    
    if (saved) {
      try {
        const data = JSON.parse(saved);
        
        if (data.nodes && Array.isArray(data.nodes) && data.nodes.length > 0) {
          // Создаем Set всех существующих ID узлов для быстрой проверки
          const existingNodeIds = new Set(data.nodes.map(n => n.id));
          
          // При загрузке скрываем дочерние ноды для свёрнутых expandable блоков и валидируем parentNode
          const loadedNodes = data.nodes.map((node) => {
            // Валидация parentNode - если родитель не существует, убираем ссылку
            let validatedNode = node;
            if (node.parentNode && !existingNodeIds.has(node.parentNode)) {
              validatedNode = { ...node, parentNode: undefined };
            }
            
            if (validatedNode.data?.blockType === 'expandable' && validatedNode.data?.isExpanded === false) {
              // Если блок свёрнут, скрываем все дочерние ноды
              const hasChildren = data.nodes.some(n => n.parentNode === validatedNode.id);
              if (hasChildren) {
                return {
                  ...validatedNode,
                  style: { ...validatedNode.style, height: EXP_ITEM_HEIGHT + EXP_PADDING_Y * 2 }
                };
              }
            }
            // Скрываем дочерние ноды, если родитель свернут
            if (validatedNode.parentNode) {
              const parent = data.nodes.find(n => n.id === validatedNode.parentNode);
              if (parent && parent.data?.blockType === 'expandable' && !parent.data?.isExpanded) {
                return { ...validatedNode, hidden: true };
              }
            }
            return validatedNode;
          });
          
          // Загружаем данные синхронно
          setNodes(loadedNodes);
          setEdges(data.edges || []);
          setFileName(data.fileName || 'Новая roadmap');
          setHistory([{ nodes: loadedNodes, edges: data.edges || [] }]);
          setHistoryIndex(0);
          setIsDataLoaded(true);
        } else {
          setIsDataLoaded(true);
        }
      } catch (error) {
        setIsDataLoaded(true);
      }
    } else {
      setIsDataLoaded(true);
    }
  }, []); // Выполняется только один раз при монтировании

  // Инициализация высоты для свёрнутых expandable блоков и скрытие дочерних нод
  // Выполняется только после загрузки данных
  React.useEffect(() => {
    if (!isDataLoaded) return; // Ждем загрузки данных
    
    setNodes((nds) => {
      if (nds.length === 0) return nds; // Нет узлов для обработки
      
      return nds.map((node) => {
        if (node.data?.blockType === 'expandable') {
          const childrenCount = nds.filter(n => n.parentNode === node.id).length;
          if (!node.data?.isExpanded) {
            // Для свёрнутого блока всегда используем минимальную высоту
            return {
              ...node,
              style: { ...node.style, height: EXP_ITEM_HEIGHT + EXP_PADDING_Y * 2 }
            };
          } else if (childrenCount > 0) {
            // Для раскрытого блока рассчитываем высоту на основе количества дочерних элементов
            const newHeight = EXP_PADDING_Y + (childrenCount - 1) * (EXP_ITEM_HEIGHT + EXP_GAP) + EXP_ITEM_HEIGHT + EXP_PADDING_Y;
            return {
              ...node,
              style: { ...node.style, height: newHeight }
            };
          }
        }
        // Скрываем/показываем дочерние ноды в зависимости от состояния родителя
        if (node.parentNode) {
          const parent = nds.find(n => n.id === node.parentNode);
          if (parent && parent.data?.blockType === 'expandable') {
            return { ...node, hidden: !parent.data?.isExpanded };
          }
        }
        return node;
      });
    });
  }, [isDataLoaded]);

  React.useEffect(() => {
    if (!isDataLoaded) return; // Ждем загрузки данных перед обновлением callbacks
    
    setNodes((nds) =>
      nds.map((node) => ({
        ...node,
        data: { ...node.data, onLabelChange: updateNodeLabel, onToggleExpand: (nodeId) => {
          setNodes((inner) => {
            const parentNode = inner.find(n => n.id === nodeId);
            if (!parentNode) return inner;
            
            const children = inner.filter(n => n.parentNode === nodeId);
            const isExpanded = !parentNode.data.isExpanded;
            
            // Рассчитываем высоту на основе количества дочерних нод
            const count = children.length;
            const newHeight = isExpanded 
              ? (count > 0 ? EXP_PADDING_Y + (count - 1) * (EXP_ITEM_HEIGHT + EXP_GAP) + EXP_ITEM_HEIGHT + EXP_PADDING_Y : EXP_ITEM_HEIGHT + EXP_PADDING_Y * 2)
              : EXP_ITEM_HEIGHT + EXP_PADDING_Y * 2;
            
            const updated = inner.map((n) => {
              if (n.id === nodeId) {
                return { ...n, data: { ...n.data, isExpanded }, style: { ...n.style, height: newHeight } };
              }
              // Скрываем/показываем дочерние ноды в зависимости от состояния родителя
              if (n.parentNode === nodeId) {
                return { ...n, hidden: !isExpanded };
              }
              return n;
            });
            
            // Пересчитываем позиции дочерних нод при раскрытии
            if (isExpanded) {
              const arranged = arrangeExpandableChildren(nodeId, updated);
              saveToHistory(arranged, edges);
              return arranged;
            }
            
            saveToHistory(updated, edges);
            return updated;
          });
        } },
      }))
    );
  }, [updateNodeLabel, edges, saveToHistory, isDataLoaded]);

  React.useEffect(() => {
    const handleClick = (e) => {
      if (showExportMenu && !e.target.closest('.export-menu-container')) {
        setShowExportMenu(false);
      }
    };
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [showExportMenu]);

  React.useEffect(() => {
    const el = reactFlowWrapper.current;
    if (!el) return;
    const blockMetaWheel = (e) => {
      if (e.metaKey) {
        e.preventDefault();
      }
    };
    el.addEventListener('wheel', blockMetaWheel, { passive: false });
    return () => el.removeEventListener('wheel', blockMetaWheel);
  }, []);

  const filteredLibrary = elementLibrary.map(cat => ({
    ...cat,
    items: cat.items.filter(item => 
      item.name.toLowerCase().includes(searchTerm.toLowerCase())
    )
  })).filter(cat => cat.items.length > 0);

  return (
    <div className="fixed inset-0 flex bg-gray-50">
      <div className="w-16 bg-gray-100 flex flex-col items-center py-4 border-r border-black">
        <button className="w-15 h-8 flex items-center justify-center mb-6 text-black hover:text-white hover:bg-gray-200 rounded-lg transition-colors cursor-pointer" title="Закрыть">
          <img src={plusSvg} alt="File" className="w-10 h-10" />
        </button>
        
        <div className="flex flex-col items-center gap-2 flex-1">
          <button className="p-3 text-black hover:text-white hover:bg-gray-200 rounded-lg transition-colors cursor-pointer" title="Файлы">
            <img src={journalSvg} alt="File" className="w-5 h-5" />
          </button>
          <button className="p-3 text-black hover:text-white hover:bg-gray-200 rounded-lg transition-colors cursor-pointer" title="Пазл">
            <img src={constructorSvg} alt="Puzzle" className="w-5 h-5" />
          </button>
          <button className="p-3 text-black hover:text-white hover:bg-gray-200 rounded-lg transition-colors cursor-pointer" title="Поиск">
            <img src={searchSvg} alt="Search" className="w-5 h-5" />
          </button>
          <button className="p-3 text-black hover:text-white hover:bg-gray-200 rounded-lg transition-colors cursor-pointer" title="Карта">
            <img src={mapSvg} alt="Map" className="w-5 h-5" />
          </button>
        </div>
          
        <button className="p-3 text-black hover:text-white hover:bg-gray-200 rounded-lg transition-colors cursor-pointer" title="Настройки">
          <img src={gearSvg} alt="Settings" className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 flex flex-col min-h-0">
        <div className="px-6 py-3 flex items-center justify-between border-b border-black">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg flex items-center justify-center">
              <img src={logo} alt="Logo" className="w-full h-full object-contain rounded-lg" />
            </div>
            
            {isEditingFileName ? (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={fileName}
                  onChange={(e) => setFileName(e.target.value)}
                  onBlur={() => setIsEditingFileName(false)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') setIsEditingFileName(false);
                    if (e.key === 'Escape') {
                      setFileName(fileName);
                      setIsEditingFileName(false);
                    }
                  }}
                  autoFocus
                  className="px-2 py-1 border border-indigo-500 rounded text-lg font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
                <button
                  onClick={() => setIsEditingFileName(false)}
                  className="p-1 text-green-600 hover:bg-green-50 rounded cursor-pointer"
                >
                  <Check size={20} />
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-semibold text-gray-800">{fileName}</h1>
                <button
                  onClick={() => setIsEditingFileName(true)}
                  className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded cursor-pointer"
                >
                  <Edit2 size={16} />
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={undo}
              disabled={historyIndex === 0}
              className={`p-2 rounded-lg transition-colors ${
                historyIndex === 0
                  ? 'text-gray-300 cursor-not-allowed'
                  : 'text-gray-600 hover:bg-gray-100 cursor-pointer'
              }`}
              title="Отменить (Ctrl+Z)"
            >
              <Undo size={20} />
            </button>

            <button
              onClick={redo}
              disabled={historyIndex >= history.length - 1}
              className={`p-2 rounded-lg transition-colors ${
                historyIndex >= history.length - 1
                  ? 'text-gray-300 cursor-not-allowed'
                  : 'text-gray-600 hover:bg-gray-100 cursor-pointer'
              }`}
              title="Повторить (Ctrl+Y)"
            >
              <Redo size={20} />
            </button>

            <div className="w-px h-6 bg-gray-300 mx-2" />

            <button
              onClick={() => fileInputRef.current?.click()}
              className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors cursor-pointer"
              title="Импорт JSON"
            >
              <Upload size={20} />
            </button>

            <div className="relative export-menu-container">
              <button
                onClick={() => setShowExportMenu(!showExportMenu)}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors cursor-pointer"
                title="Сохранить"
              >
                <Download size={18} />
                Сохранить
                <ChevronDown size={16} />
              </button>

              {showExportMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
                  <button
                    onClick={() => {
                      exportToJSON();
                      setShowExportMenu(false);
                    }}
                    className="w-full px-4 py-2 text-left text-sm hover:bg-gray-100 flex items-center gap-2 cursor-pointer"
                  >
                    <Download size={16} />
                    Сохранить как JSON
                  </button>
                  <button
                    onClick={() => {
                      exportToPDF();
                      setShowExportMenu(false);
                    }}
                    className="w-full px-4 py-2 text-left text-sm hover:bg-gray-100 flex items-center gap-2 cursor-pointer"
                  >
                    <Download size={16} />
                    Экспорт в PDF
                  </button>
                </div>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              onChange={importFromJSON}
              style={{ display: 'none' }}
            />
          </div>
        </div>

        <div className="flex-1 flex min-h-0">
          {/* Левая панель элементов */}
          <div className={`${isLeftPanelOpen ? 'w-72' : 'w-0'} bg-white border-r border-black flex flex-col transition-all duration-200 overflow-hidden`}>
            <div className="p-4 border-b border-gray-200">
              <h2 className="text-lg font-bold text-gray-800 mb-3">Элементы</h2>
              <div className="relative">
                <img src={searchSvg} alt="Search" className="absolute left-3 top-2.5 text-gray-400" style={{ width: '18px', height: '18px' }} />
                <input
                  type="text"
                  placeholder="Поиск элементов"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-3">
              {filteredLibrary.map((category) => {
                const Icon = category.icon;
                return (
                  <div key={category.category} className="mb-3">
                    <button
                      onClick={() => toggleCategory(category.category)}
                      className="flex items-center gap-2 w-full text-left font-semibold text-gray-700 hover:text-gray-900 px-2 py-2 rounded-md hover:bg-gray-50 cursor-pointer"
                    >
                      {expandedCategories.includes(category.category) ? (
                        <ChevronDown size={16} />
                      ) : (
                        <ChevronRight size={16} />
                      )}
                      <Icon size={16} />
                      <span className="text-sm">{category.category}</span>
                    </button>
                    
                    {expandedCategories.includes(category.category) && (
                      <div className="space-y-1 mt-1 ml-2">
                        {category.items.map((item) => (
                          <div
                            key={item.name}
                            draggable
                            onDragStart={(e) => onDragStart(e, item)}
                            className="px-3 py-2.5 text-sm bg-gray-50 hover:bg-indigo-50 hover:text-indigo-700 rounded-md transition-colors border border-gray-200 hover:border-indigo-300 cursor-move"
                          >
                            {item.name}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div 
            ref={reactFlowWrapper}
            className="flex-1 relative react-flow-wrapper"
            onDrop={onDrop}
            onDragOver={onDragOver}
            onMouseMove={(e) => {
              // Сохраняем позицию мыши для вставки
              lastMousePosition.current = { x: e.clientX, y: e.clientY };
            }}
          >
            {/* Кнопки сворачивания/разворачивания боковых панелей, всегда прижаты к краям рабочей области */}
            <button
              onClick={() => setIsLeftPanelOpen((v) => !v)}
              className="absolute left-2 top-4 z-20 w-7 h-7 flex items-center justify-center bg-white border border-gray-300 rounded-full shadow-sm text-xs cursor-pointer hover:bg-gray-50"
              title={isLeftPanelOpen ? 'Скрыть панель элементов' : 'Показать панель элементов'}
            >
              {isLeftPanelOpen ? '‹' : '›'}
            </button>
            <button
              onClick={() => setIsRightPanelOpen((v) => !v)}
              className="absolute right-2 top-4 z-20 w-7 h-7 flex items-center justify-center bg-white border border-gray-300 rounded-full shadow-sm text-xs cursor-pointer hover:bg-gray-50"
              title={isRightPanelOpen ? 'Скрыть панель редактора' : 'Показать панель редактора'}
            >
              {isRightPanelOpen ? '›' : '‹'}
            </button>
            <ReactFlow
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              onConnect={onConnect}
              onNodeClick={onNodeClick}
              onNodeDrag={onNodeDrag}
              onNodeDragStop={onNodeDragStop}
              onEdgeClick={onEdgeClick}
              onPaneClick={onPaneClickWithPaste}
              onPaneContextMenu={(e) => {
                // Разрешаем контекстное меню для вставки
                if (copiedNodes.length > 0) {
                  e.preventDefault();
                  pasteNode(e);
                }
              }}
              nodeTypes={memoizedNodeTypes}
              selectionOnDrag
              panOnDrag={[1, 2]}
              panOnScroll
              panOnScrollMode="vertical"
              zoomOnScroll={false}
              zoomOnPinch
              fitView
              connectionLineStyle={{ stroke: '#3b82f6', strokeWidth: 2 }}
              connectionLineType="smoothstep"
            >
              <Controls />
              <MiniMap nodeColor={(node) => node.data?.background || '#fbbf24'} />
              <Background variant="dots" gap={16} size={1} />
            </ReactFlow>
          </div>

          {/* Правая панель редактора */}
          <div className={`${isRightPanelOpen ? 'w-80' : 'w-0'} bg-white border-l border-black overflow-y-auto transition-all duration-200 overflow-hidden relative`}>
            {showDescriptionEditor && descriptionData ? (
              // Редактор описания
              <div className="p-4">
                <div className="flex items-center justify-between mb-4 pb-3 border-b">
                  <h2 className="text-lg font-bold text-gray-800">Редактор описания</h2>
                  <button
                    onClick={closeDescriptionEditor}
                    className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg cursor-pointer transition-colors"
                  >
                    <X size={18} />
                  </button>
                </div>

                <div className="space-y-4">
                  {/* Название блока */}
                  <div className="mb-4">
                    <h3 className="text-xl font-bold text-gray-900" style={{ fontFamily: 'ALS Sirius, sans-serif' }}>
                      {descriptionData.nodeLabel || 'Название блока'}
                    </h3>
                  </div>

                  {/* Статус */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-2">СТАТУС</label>
                    <StatusButton
                      value={descriptionData.status || ''}
                      onChange={(e) => setDescriptionData({ ...descriptionData, status: e.target.value })}
                    />
                  </div>

                  {/* Текст описания */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-2">ТЕКСТ ОПИСАНИЯ</label>
                    <textarea
                      value={descriptionData.descriptionText || ''}
                      onChange={(e) => setDescriptionData({ ...descriptionData, descriptionText: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm resize-none"
                      rows={6}
                      placeholder="Введите описание дисциплины..."
                    />
                  </div>

                  {/* Секция "Что нужно знать?" */}
                  <div>
                    <SectionDivider 
                      label={descriptionData.sections?.whatToKnow?.label || 'Что нужно знать?'}
                      color={descriptionData.sections?.whatToKnow?.color || '#fdcf67'}
                    />
                    <div className="space-y-2">
                      {(descriptionData.sections?.whatToKnow?.items || []).map((item, index) => (
                          <div key={index} className="flex items-center gap-2">
                            <div className="flex-shrink-0 size-[16px]">
                              <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 16 16">
                                <circle cx="8" cy="8" r="7" stroke={descriptionData.sections?.whatToKnow?.color || '#fdcf67'} strokeWidth="2" />
                              </svg>
                            </div>
                            <input
                              type="text"
                              value={item.text || ''}
                              onChange={(e) => {
                                const newItems = [...(descriptionData.sections?.whatToKnow?.items || [])];
                                newItems[index] = { ...newItems[index], text: e.target.value };
                                setDescriptionData({
                                  ...descriptionData,
                                  sections: {
                                    ...descriptionData.sections,
                                    whatToKnow: {
                                      ...descriptionData.sections?.whatToKnow,
                                      items: newItems
                                    }
                                  }
                                });
                              }}
                              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                              placeholder="Введите пункт"
                            />
                            <button
                              onClick={() => {
                                const newItems = (descriptionData.sections?.whatToKnow?.items || []).filter((_, i) => i !== index);
                                setDescriptionData({
                                  ...descriptionData,
                                  sections: {
                                    ...descriptionData.sections,
                                    whatToKnow: {
                                      ...descriptionData.sections?.whatToKnow,
                                      items: newItems
                                    }
                                  }
                                });
                              }}
                              className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                      ))}
                    </div>
                    <button
                      onClick={() => {
                        const newItems = [...(descriptionData.sections?.whatToKnow?.items || []), { text: '' }];
                        setDescriptionData({
                          ...descriptionData,
                          sections: {
                            ...descriptionData.sections,
                            whatToKnow: {
                              ...descriptionData.sections?.whatToKnow,
                              items: newItems
                            }
                          }
                        });
                      }}
                      className="mt-2 px-3 py-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors cursor-pointer text-xs font-medium"
                    >
                      + Добавить пункт
                    </button>
                  </div>

                  {/* Секция "Где пригодится?" */}
                  <div>
                    <SectionDivider 
                      label={descriptionData.sections?.whereUseful?.label || 'Где пригодится?'}
                      color={descriptionData.sections?.whereUseful?.color || '#64f264'}
                    />
                    <div className="space-y-2">
                      {(descriptionData.sections?.whereUseful?.items || []).map((item, index) => (
                        <div key={index} className="flex items-center gap-2">
                          <div className="flex-shrink-0 size-[16px]">
                            <svg className="block size-full" fill="none" preserveAspectRatio="none" viewBox="0 0 16 16">
                              <circle cx="8" cy="8" r="7" stroke={descriptionData.sections?.whereUseful?.color || '#64f264'} strokeWidth="2" />
                            </svg>
                          </div>
                          <input
                            type="text"
                            value={item.text || ''}
                            onChange={(e) => {
                              const newItems = [...(descriptionData.sections?.whereUseful?.items || [])];
                              newItems[index] = { ...newItems[index], text: e.target.value };
                              setDescriptionData({
                                ...descriptionData,
                                sections: {
                                  ...descriptionData.sections,
                                  whereUseful: {
                                    ...descriptionData.sections?.whereUseful,
                                    items: newItems
                                  }
                                }
                              });
                            }}
                            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
                            placeholder="Введите пункт"
                          />
                          <button
                            onClick={() => {
                              const newItems = (descriptionData.sections?.whereUseful?.items || []).filter((_, i) => i !== index);
                              setDescriptionData({
                                ...descriptionData,
                                sections: {
                                  ...descriptionData.sections,
                                  whereUseful: {
                                    ...descriptionData.sections?.whereUseful,
                                    items: newItems
                                  }
                                }
                              });
                            }}
                            className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      ))}
                    </div>
                    <button
                      onClick={() => {
                        const newItems = [...(descriptionData.sections?.whereUseful?.items || []), { text: '' }];
                        setDescriptionData({
                          ...descriptionData,
                          sections: {
                            ...descriptionData.sections,
                            whereUseful: {
                              ...descriptionData.sections?.whereUseful,
                              items: newItems
                            }
                          }
                        });
                      }}
                      className="mt-2 px-3 py-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors cursor-pointer text-xs font-medium"
                    >
                      + Добавить пункт
                    </button>
                  </div>

                  {/* Секция "Полезные источники" */}
                  <div>
                    <SectionDivider 
                      label={descriptionData.sections?.usefulSources?.label || 'Полезные источники'}
                      color={descriptionData.sections?.usefulSources?.color || '#6780fd'}
                    />
                    <div className="space-y-2">
                      {(descriptionData.sections?.usefulSources?.tags || []).map((tag, index) => {
                        const typeColors = {
                          'Статья': '#fdcf67',
                          'Учебник': '#64f264',
                          'Видео': '#6780fd',
                          'Курс': '#fd6780',
                          'Документация': '#fdcf67'
                        };
                        const currentColor = tag.type ? typeColors[tag.type] : null;
                        return (
                          <div key={index} className="flex items-center gap-2">
                            <select
                              value={tag.type || ''}
                              onChange={(e) => {
                                const newType = e.target.value;
                                const newColor = typeColors[newType] || null;
                                const newTags = [...(descriptionData.sections?.usefulSources?.tags || [])];
                                newTags[index] = { ...newTags[index], type: newType, color: newColor };
                                setDescriptionData({
                                  ...descriptionData,
                                  sections: {
                                    ...descriptionData.sections,
                                    usefulSources: {
                                      ...descriptionData.sections?.usefulSources,
                                      tags: newTags
                                    }
                                  }
                                });
                              }}
                              className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm cursor-pointer"
                              style={{ 
                                backgroundColor: currentColor || 'white',
                                color: currentColor ? 'white' : '#000',
                                fontFamily: 'ALS Sirius, sans-serif',
                                fontWeight: currentColor ? 'bold' : 'normal',
                                width: '120px',
                                flexShrink: 0
                              }}
                            >
                              <option value="" style={{ backgroundColor: 'white', color: '#000' }}>Тип</option>
                              <option value="Статья" style={{ backgroundColor: '#fdcf67', color: 'white' }}>Статья</option>
                              <option value="Учебник" style={{ backgroundColor: '#64f264', color: 'white' }}>Учебник</option>
                              <option value="Видео" style={{ backgroundColor: '#6780fd', color: 'white' }}>Видео</option>
                              <option value="Курс" style={{ backgroundColor: '#fd6780', color: 'white' }}>Курс</option>
                              <option value="Документация" style={{ backgroundColor: '#fdcf67', color: 'white' }}>Документация</option>
                            </select>
                            <input
                              type="text"
                              value={tag.url || ''}
                              onChange={(e) => {
                                const newTags = [...(descriptionData.sections?.usefulSources?.tags || [])];
                                newTags[index] = { ...newTags[index], url: e.target.value };
                                setDescriptionData({
                                  ...descriptionData,
                                  sections: {
                                    ...descriptionData.sections,
                                    usefulSources: {
                                      ...descriptionData.sections?.usefulSources,
                                      tags: newTags
                                    }
                                  }
                                });
                              }}
                              className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm min-w-0"
                              placeholder="URL"
                            />
                            <button
                              onClick={() => {
                                const newTags = (descriptionData.sections?.usefulSources?.tags || []).filter((_, i) => i !== index);
                                setDescriptionData({
                                  ...descriptionData,
                                  sections: {
                                    ...descriptionData.sections,
                                    usefulSources: {
                                      ...descriptionData.sections?.usefulSources,
                                      tags: newTags
                                    }
                                  }
                                });
                              }}
                              className="p-2 text-red-500 hover:text-red-700 hover:bg-red-50 rounded-lg cursor-pointer flex-shrink-0"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        );
                      })}
                    </div>
                    <button
                      onClick={() => {
                        const newTags = [...(descriptionData.sections?.usefulSources?.tags || []), { type: '', url: '', color: null }];
                        setDescriptionData({
                          ...descriptionData,
                          sections: {
                            ...descriptionData.sections,
                            usefulSources: {
                              ...descriptionData.sections?.usefulSources,
                              tags: newTags
                            }
                          }
                        });
                      }}
                      className="mt-2 px-3 py-1.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors cursor-pointer text-xs font-medium"
                    >
                      + Добавить источник
                    </button>
                  </div>

                  {/* Кнопка сохранения */}
                  <div className="flex justify-end pt-4 border-t">
                    <button
                      onClick={saveDescription}
                      className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors cursor-pointer text-sm font-medium"
                    >
                      Сохранить
                    </button>
                  </div>
                </div>
              </div>
            ) : (() => {
              const allNodes = getNodes();
              const selectedNodes = allNodes.filter(n => n.selected);
              return selectedNode || selectedNodes.length > 0;
            })() && (() => {
              const allNodes = getNodes();
              const selectedNodes = allNodes.filter(n => n.selected);
              const nodesToEdit = selectedNodes.length > 0 ? selectedNodes : (selectedNode ? [selectedNode] : []);
              const displayNode = selectedNode || selectedNodes[0] || null;
              
              return (
              <div className="p-4">
                <div className="flex items-center justify-between mb-4 pb-3 border-b">
                  <h2 className="text-lg font-bold text-gray-800">
                    Редактор {nodesToEdit.length > 1 ? `(${nodesToEdit.length} блоков)` : ''}
                  </h2>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={copyNode} 
                      className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg cursor-pointer"
                      title="Копировать (Ctrl+C)"
                    >
                      <Copy size={18} />
                    </button>
                    <button 
                      onClick={() => pasteNode(null, true)} 
                      disabled={copiedNodes.length === 0}
                      className={`p-2 rounded-lg cursor-pointer ${
                        copiedNodes.length > 0
                          ? 'text-indigo-600 hover:bg-indigo-50' 
                          : 'text-gray-300 cursor-not-allowed'
                      }`}
                      title={copiedNodes.length > 0 ? `Вставить ${copiedNodes.length} блок(ов) в центр (Ctrl+V)` : "Скопируйте блок для вставки"}
                    >
                      <Clipboard size={18} />
                    </button>
                    <button onClick={deleteNode} className="p-2 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer" title="Удалить">
                    <Trash2 size={18} />
                  </button>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-2">ТИП БЛОКА</label>
                    <div className="grid grid-cols-2 gap-2 mb-2">
                      {[ 'sectionTitle','main','sub','expandable','description','info' ].filter(k => elementPresets[k]).map((typeKey) => {
                        const preset = elementPresets[typeKey];
                        const typeNames = {
                          sectionTitle: 'Заголовок',
                          main: 'Дисциплина',
                          sub: 'Раздел/Тема',
                          expandable: 'Раскрываемая тема',
                          description: 'Текст',
                          info: 'Текст с рамкой',
                        };
                        const allNodes = getNodes();
                        const selectedNodes = allNodes.filter(n => n.selected);
                        const nodesToCheck = selectedNodes.length > 0 ? selectedNodes : (selectedNode ? [selectedNode] : []);
                        const isActive = nodesToCheck.length > 0 && nodesToCheck.every(n => n.data?.blockType === typeKey);
                        return (
                          <button
                            key={typeKey}
                            onClick={() => {
                              updateNodeStyle('blockType', typeKey);
                              updateNodeStyle('background', preset.background);
                              updateNodeStyle('color', preset.color);
                              updateNodeStyle('borderColor', preset.borderColor);
                              updateNodeStyle('fontSize', preset.fontSize);
                              updateNodeStyle('isBold', preset.isBold);
                              if (preset.width && preset.height) {
                                const allNodesForUpdate = getNodes();
                                const selectedNodesForUpdate = allNodesForUpdate.filter(n => n.selected);
                                const nodesToUpdateSize = selectedNodesForUpdate.length > 0 ? selectedNodesForUpdate : (selectedNode ? [selectedNode] : []);
                                const nodeIdsToUpdate = nodesToUpdateSize.map(n => n.id);
                                
                                setNodes((nds) => {
                                  const newNodes = nds.map((node) =>
                                    nodeIdsToUpdate.includes(node.id)
                                      ? { 
                                          ...node, 
                                          style: { ...node.style, width: preset.width, height: preset.height }
                                        }
                                      : node
                                  );
                                  saveToHistory(newNodes, edges);
                                  return newNodes;
                                });
                              }
                            }}
                            className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer border-2 ${
                              isActive
                                ? 'bg-indigo-600 text-white border-indigo-700'
                                : 'bg-gray-100 hover:bg-gray-200 text-gray-700 border-gray-300'
                            }`}
                            style={!isActive ? { 
                              background: preset.background, 
                              color: preset.color,
                              borderColor: preset.borderColor 
                            } : {}}
                          >
                            {typeKey === 'expandable' ? (
                              <div className="relative w-full">
                                <div
                                  className="w-full rounded-md"
                                  style={{
                                    background: '#fdcf67',
                                    border: '2px solid #1d1d1d',
                                    borderRadius: 8,
                                    padding: '8px 10px',
                                    textAlign: 'center',
                                    color: '#000',
                                    fontWeight: 500,
                                  }}
                                >
                                  {typeNames[typeKey] || typeKey}
                                </div>
                                <div
                                  aria-hidden
                                  style={{
                                    position: 'absolute',
                                    top: -6,
                                    right: -6,
                                    width: 18,
                                    height: 18,
                                    borderRadius: 4,
                                    border: '2px solid #1d1d1d',
                                    background: '#fff',
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'center',
                                    fontSize: 12,
                                    lineHeight: '12px',
                                    pointerEvents: 'none',
                                  }}
                                >
                                  ×
                                </div>
                              </div>
                            ) : (
                              typeNames[typeKey] || typeKey
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {nodesToEdit.length === 1 && (
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-2">ТЕКСТ</label>
                    <textarea
                        value={displayNode?.data?.label || ''}
                      onChange={(e) => updateNodeStyle('label', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm resize-none"
                      rows={3}
                      placeholder="Введите текст или несколько строк (каждая строка - отдельный элемент)"
                    />
                  </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-2">РАЗМЕР ШРИФТА</label>
                    <select
                      value={displayNode?.data?.fontSize || '14px'}
                      onChange={(e) => updateNodeStyle('fontSize', e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm cursor-pointer"
                    >
                      {fontSizes.map((size) => (
                        <option key={size} value={size}>{size}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-2">ВЫРАВНИВАНИЕ</label>
                    <div className="grid grid-cols-3 gap-2">
                      {textAligns.map((align) => {
                        const allSame = nodesToEdit.every(n => n.data?.textAlign === align.value);
                        const someSame = nodesToEdit.some(n => n.data?.textAlign === align.value);
                        return (
                        <button
                          key={align.value}
                          onClick={() => updateNodeStyle('textAlign', align.value)}
                          className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                              allSame || (nodesToEdit.length === 1 && displayNode?.data?.textAlign === align.value)
                              ? 'bg-indigo-600 text-white'
                                : someSame
                                ? 'bg-indigo-300 text-white'
                              : 'bg-gray-100 hover:bg-gray-200'
                          }`}
                        >
                          {align.name}
                        </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-2">СТИЛЬ ТЕКСТА</label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        onClick={() => toggleNodeStyle('isBold')}
                        className={`px-3 py-2 rounded-lg text-sm font-bold transition-colors cursor-pointer ${
                          nodesToEdit.every(n => n.data?.isBold) || (nodesToEdit.length === 1 && displayNode?.data?.isBold)
                            ? 'bg-indigo-600 text-white'
                            : nodesToEdit.some(n => n.data?.isBold)
                            ? 'bg-indigo-300 text-white'
                            : 'bg-gray-100 hover:bg-gray-200'
                        }`}
                      >
                        Ж
                      </button>
                      <button
                        onClick={() => toggleNodeStyle('isItalic')}
                        className={`px-3 py-2 rounded-lg text-sm italic transition-colors cursor-pointer ${
                          nodesToEdit.every(n => n.data?.isItalic) || (nodesToEdit.length === 1 && displayNode?.data?.isItalic)
                            ? 'bg-indigo-600 text-white'
                            : nodesToEdit.some(n => n.data?.isItalic)
                            ? 'bg-indigo-300 text-white'
                            : 'bg-gray-100 hover:bg-gray-200'
                        }`}
                      >
                        К
                      </button>
                      <button
                        onClick={() => toggleNodeStyle('isUnderline')}
                        className={`px-3 py-2 rounded-lg text-sm underline transition-colors cursor-pointer ${
                          nodesToEdit.every(n => n.data?.isUnderline) || (nodesToEdit.length === 1 && displayNode?.data?.isUnderline)
                            ? 'bg-indigo-600 text-white'
                            : nodesToEdit.some(n => n.data?.isUnderline)
                            ? 'bg-indigo-300 text-white'
                            : 'bg-gray-100 hover:bg-gray-200'
                        }`}
                      >
                        Ч
                      </button>
                    </div>
                  </div>

                  {nodesToEdit.length === 1 && (
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-2">ОПИСАНИЕ БЛОКА</label>
                    <button
                      onClick={openDescriptionEditor}
                      className="w-full px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors text-sm font-medium cursor-pointer"
                    >
                      Редактировать описание
                    </button>
                  </div>
                  )}

                  {null}
                </div>
              </div>
              );
            })()}

            {selectedEdge && (
              <div className="p-4">
                <div className="flex items-center justify-between mb-4 pb-3 border-b">
                  <h2 className="text-lg font-bold text-gray-800">Редактор связи</h2>
                  <button onClick={deleteEdge} className="p-2 text-red-500 hover:bg-red-50 rounded-lg cursor-pointer">
                    <Trash2 size={18} />
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-2">СТИЛЬ ЛИНИИ</label>
                    <div className="space-y-2">
                      {edgeStyles.map((style) => {
                        const isActive = selectedEdge?.style?.strokeDasharray === style.strokeDasharray;
                        return (
                          <button
                            key={style.name}
                            onClick={() => updateEdgeStyle('strokeDasharray', style.strokeDasharray)}
                            className={`w-full px-3 py-3 rounded-lg text-sm text-left font-medium transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-indigo-600 text-white'
                                : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                            }`}
                          >
                            {style.name}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-2">ТИП СГИБОВ</label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        onClick={() => updateEdgeType('smoothstep')}
                        className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                          (selectedEdge?.type || 'smoothstep') === 'smoothstep'
                            ? 'bg-indigo-600 text-white'
                            : 'bg-gray-100 hover:bg-gray-200'
                        }`}
                      >
                        Прямые скруглённые
                      </button>
                      <button
                        onClick={() => updateEdgeType('straight')}
                        className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                          selectedEdge?.type === 'straight'
                            ? 'bg-indigo-600 text-white'
                            : 'bg-gray-100 hover:bg-gray-200'
                        }`}
                      >
                        Прямые
                      </button>
                      <button
                        onClick={() => updateEdgeType('simplebezier')}
                        className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                          selectedEdge?.type === 'simplebezier'
                            ? 'bg-indigo-600 text-white'
                            : 'bg-gray-100 hover:bg-gray-200'
                        }`}
                      >
                        Кривая
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-2">ЦВЕТ СТРЕЛКИ</label>
                    <div className="grid grid-cols-4 gap-2">
                      {colorThemes.map((theme) => {
                        // Используем оригинальный цвет для сравнения
                        const originalStroke = selectedEdge?.data?.originalStroke || selectedEdge?.style?.stroke || '#3b82f6';
                        const isActive = originalStroke === theme.border;
                        
                        return (
                          <button
                            key={theme.name}
                            onClick={() => updateEdgeStyle('stroke', theme.border)}
                            className={`w-full h-10 rounded-lg border-2 hover:scale-105 transition-transform cursor-pointer ${
                              isActive ? 'ring-2 ring-indigo-500 ring-offset-2' : ''
                            }`}
                            style={{ background: theme.border, borderColor: theme.border }}
                            title={theme.name}
                          />
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-2">ТОЛЩИНА ЛИНИИ</label>
                    {(() => {
                      // Вычисляем оригинальную толщину (учитывая, что при выделении она может быть увеличена)
                      const currentWidth = selectedEdge?.style?.strokeWidth || 2;
                      const originalWidth = selectedEdge?.data?.originalStrokeWidth || (currentWidth > 3 ? currentWidth - 1 : currentWidth);
                      return (
                        <>
                          <input
                            type="range"
                            min="1"
                            max="6"
                            value={originalWidth}
                            onChange={(e) => updateEdgeStyle('strokeWidth', parseInt(e.target.value))}
                            className="w-full cursor-pointer"
                          />
                          <div className="text-xs text-gray-500 text-center mt-1">{originalWidth}px</div>
                        </>
                      );
                    })()}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-2">НАКОНЕЧНИК</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => updateEdgeArrow(true)}
                        className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                          selectedEdge?.data?.hasArrow === false
                            ? 'bg-gray-100 hover:bg-gray-200'
                            : 'bg-indigo-600 text-white'
                        }`}
                      >
                        С наконечником
                      </button>
                      <button
                        onClick={() => updateEdgeArrow(false)}
                        className={`px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                          selectedEdge?.data?.hasArrow === false
                            ? 'bg-indigo-600 text-white'
                            : 'bg-gray-100 hover:bg-gray-200'
                        }`}
                      >
                        Без наконечника
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {isRightPanelOpen && !showDescriptionEditor && !selectedNode && !selectedEdge && !descriptionData && (
              <div className="flex flex-col items-center justify-center h-full text-center text-gray-500 p-8">
                <img src={gearSvg} alt="Settings" className="mb-4 opacity-20" style={{ width: '48px', height: '48px' }} />
                <p className="text-sm font-medium mb-2">Редактор элементов</p>
                <p className="text-xs opacity-60 leading-relaxed">
                  Перетащите элементы из панели на холст
                  <br />
                  Выберите элемент для редактирования
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function RoadmapConstructor() {
  return (
    <ReactFlowProvider>
      <RoadmapConstructorInner />
    </ReactFlowProvider>
  );
}