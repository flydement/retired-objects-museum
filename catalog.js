/**
 * 旧物退役博物馆 · 馆藏目录与静物线描插画库
 * Museum of Retired Objects — Curated Catalog & Still-Life Illustrations
 */
(function (global) {
  'use strict';

  const CATEGORIES = ['全部', '器物', '数码', '衣物', '纸墨', '纪念', '厨具', '玩具', '出行', '运动'];

  const DESTINATIONS = [
    {
      value: '转赠有缘人',
      label: '转赠有缘人',
      note: '延续物命，奔赴下一段日常'
    },
    {
      value: '环保回收',
      label: '环保回收',
      note: '归入循环，化作新的材料新生'
    },
    {
      value: '慈善捐赠',
      label: '慈善捐赠',
      note: '传递余温，陪伴需要它的人'
    },
    {
      value: '安心告别',
      label: '安心告别',
      note: '功德圆满，妥善收纳或道别'
    }
  ];

  /**
   * 24 款定制极简静物线描 SVG 插画
   * 统一规格：viewBox="0 0 240 200"，炭墨细线 + 暖宣纸微填 + 朱红/黄铜点睛
   */
  const ILLUSTRATIONS = [
    {
      id: 'enamel-mug',
      name: '掉漆搪瓷杯',
      category: '器物',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200" width="240" height="200" fill="none">
        <ellipse cx="116" cy="162" rx="58" ry="8" fill="#D9E2E6"/>
        <line x1="48" y1="162" x2="188" y2="162" stroke="#1C1B18" stroke-width="0.9" stroke-opacity="0.28"/>
        <path d="M102 52 C99 42, 108 36, 105 25" stroke="#5E7380" stroke-width="1.2" stroke-linecap="round" stroke-opacity="0.72"/>
        <path d="M120 48 C117 38, 126 32, 122 20" stroke="#5E7380" stroke-width="1.2" stroke-linecap="round" stroke-opacity="0.55"/>
        <path d="M137 54 C135 45, 142 40, 140 31" stroke="#5E7380" stroke-width="1.1" stroke-linecap="round" stroke-opacity="0.45"/>
        <path d="M76 74 L76 146 C76 154, 94 160, 118 160 C142 160, 160 154, 160 146 L160 74 Z" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M76 138 C76 145, 94 150, 118 150 C142 150, 160 145, 160 138" stroke="#1C1B18" stroke-width="0.9" stroke-opacity="0.22"/>
        <ellipse cx="118" cy="74" rx="42" ry="11" fill="#E7EEF0" stroke="#1C1B18" stroke-width="1.5"/>
        <ellipse cx="118" cy="74" rx="35" ry="7.5" fill="#DCE5E8" stroke="#1C1B18" stroke-width="0.85" stroke-opacity="0.45"/>
        <path d="M160 88 C181 88, 188 100, 186 116 C184 131, 174 139, 160 138" stroke="#1C1B18" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M160 97 C173 97, 177 105, 176 115 C175 124, 169 129, 160 129" stroke="#1C1B18" stroke-width="1.1" stroke-linecap="round" stroke-opacity="0.65"/>
        <path d="M78 82 C88 86, 102 88, 118 88 C134 88, 148 86, 158 82" stroke="#1C1B18" stroke-width="1.2"/>
        <path d="M89 83 C92 80, 97 82, 95 86 C93 88, 88 87, 89 83 Z" fill="#1C1B18"/>
        <path d="M142 132 C145 130, 149 133, 147 137 C144 139, 140 136, 142 132 Z" fill="#B83B28" fill-opacity="0.82"/>
        <line x1="94" y1="108" x2="142" y2="108" stroke="#B83B28" stroke-width="1.1" stroke-opacity="0.65"/>
        <line x1="104" y1="115" x2="132" y2="115" stroke="#1C1B18" stroke-width="0.9" stroke-opacity="0.35"/>
      </svg>`
    },
    {
      id: 'mechanical-keyboard',
      name: '旧机械键盘',
      category: '数码',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200" width="240" height="200" fill="none">
        <ellipse cx="120" cy="154" rx="84" ry="8" fill="#D9E2E6"/>
        <path d="M122 68 C122 46, 142 46, 142 36 C142 29, 152 29, 152 36 C152 43, 162 43, 162 36 C162 29, 172 29, 172 36 C172 44, 184 44, 194 34" stroke="#1C1B18" stroke-width="1.3" stroke-linecap="round" stroke-opacity="0.72"/>
        <rect x="34" y="68" width="172" height="76" rx="5" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.5"/>
        <rect x="40" y="74" width="160" height="64" rx="2.5" fill="#E7EEF0" stroke="#1C1B18" stroke-width="0.9" stroke-opacity="0.45"/>
        <g stroke="#1C1B18" stroke-width="1.1" fill="#F7F9F9">
          <rect x="46" y="80" width="12" height="10" rx="1.5" fill="#B83B28" fill-opacity="0.82"/>
          <rect x="61" y="80" width="12" height="10" rx="1.5"/>
          <rect x="76" y="80" width="12" height="10" rx="1.5"/>
          <rect x="91" y="80" width="12" height="10" rx="1.5"/>
          <rect x="106" y="80" width="12" height="10" rx="1.5"/>
          <rect x="121" y="80" width="12" height="10" rx="1.5"/>
          <rect x="136" y="80" width="12" height="10" rx="1.5"/>
          <rect x="151" y="80" width="12" height="10" rx="1.5"/>
          <rect x="166" y="80" width="28" height="10" rx="1.5"/>

          <rect x="46" y="94" width="18" height="10" rx="1.5"/>
          <rect x="67" y="94" width="12" height="10" rx="1.5"/>
          <rect x="82" y="94" width="12" height="10" rx="1.5" fill="#D5E0E4"/>
          <rect x="97" y="94" width="12" height="10" rx="1.5"/>
          <rect x="112" y="94" width="12" height="10" rx="1.5"/>
          <rect x="127" y="94" width="12" height="10" rx="1.5"/>
          <rect x="142" y="94" width="12" height="10" rx="1.5"/>
          <rect x="157" y="94" width="12" height="10" rx="1.5"/>
          <rect x="172" y="94" width="22" height="10" rx="1.5"/>

          <rect x="46" y="108" width="22" height="10" rx="1.5"/>
          <rect x="71" y="108" width="12" height="10" rx="1.5" fill="#D5E0E4"/>
          <rect x="86" y="108" width="12" height="10" rx="1.5" fill="#D5E0E4"/>
          <rect x="101" y="108" width="12" height="10" rx="1.5" fill="#D5E0E4"/>
          <rect x="116" y="108" width="12" height="10" rx="1.5"/>
          <rect x="131" y="108" width="12" height="10" rx="1.5"/>
          <rect x="146" y="108" width="12" height="10" rx="1.5"/>
          <rect x="161" y="108" width="33" height="10" rx="1.5" fill="#E3EAED"/>

          <rect x="46" y="122" width="16" height="10" rx="1.5"/>
          <rect x="65" y="122" width="16" height="10" rx="1.5"/>
          <rect x="84" y="122" width="66" height="10" rx="1.5" fill="#DCE5E8"/>
          <rect x="153" y="122" width="12" height="10" rx="1.5"/>
          <rect x="168" y="122" width="12" height="10" rx="1.5"/>
          <rect x="183" y="122" width="11" height="10" rx="1.5"/>
        </g>
        <path d="M104 127 C112 125.5, 122 125.5, 130 127" stroke="#5E7380" stroke-width="1" stroke-linecap="round" stroke-opacity="0.75"/>
        <line x1="34" y1="149" x2="206" y2="149" stroke="#1C1B18" stroke-width="1.2" stroke-opacity="0.35"/>
      </svg>`
    },
    {
      id: 'film-camera',
      name: '二手胶片相机',
      category: '纪念',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200" width="240" height="200" fill="none">
        <ellipse cx="120" cy="158" rx="68" ry="8" fill="#D9E2E6"/>
        <path d="M56 76 L64 60 L96 60 L102 68 L178 68 C184 68, 188 72, 188 78 L188 144 C188 150, 184 154, 178 154 L62 154 C56 154, 52 150, 52 144 L52 82 C52 79, 53.5 76, 56 76 Z" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.5" stroke-linejoin="round"/>
        <line x1="52" y1="90" x2="188" y2="90" stroke="#1C1B18" stroke-width="1.1"/>
        <rect x="52" y="90" width="136" height="48" fill="#E7EEF0" stroke="#1C1B18" stroke-width="0.9" stroke-opacity="0.35"/>
        <rect x="66" y="69" width="24" height="14" rx="2" fill="#D9E2E6" stroke="#1C1B18" stroke-width="1.2"/>
        <rect x="98" y="73" width="12" height="10" rx="1.5" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.1"/>
        <rect x="148" y="59" width="20" height="9" rx="1.5" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.3"/>
        <line x1="154" y1="59" x2="154" y2="68" stroke="#1C1B18" stroke-width="0.9"/>
        <line x1="162" y1="59" x2="162" y2="68" stroke="#1C1B18" stroke-width="0.9"/>
        <path d="M132 68 L132 61 L142 61" stroke="#1C1B18" stroke-width="1.3" stroke-linecap="round"/>
        <circle cx="176" cy="79" r="3.2" fill="#B83B28"/>
        <circle cx="122" cy="116" r="32" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.6"/>
        <circle cx="122" cy="116" r="24" fill="#E7EEF0" stroke="#1C1B18" stroke-width="1.2"/>
        <circle cx="122" cy="116" r="15" fill="#D5E0E4" stroke="#1C1B18" stroke-width="1.1"/>
        <circle cx="122" cy="116" r="6.5" fill="#1C1B18" fill-opacity="0.82"/>
        <path d="M113 107 A12 12 0 0 1 128 104" stroke="#F7F9F9" stroke-width="1.5" stroke-linecap="round"/>
        <circle cx="72" cy="114" r="4" stroke="#5E7380" stroke-width="1.1"/>
        <line x1="46" y1="98" x2="52" y2="98" stroke="#1C1B18" stroke-width="1.4" stroke-linecap="round"/>
        <line x1="188" y1="98" x2="194" y2="98" stroke="#1C1B18" stroke-width="1.4" stroke-linecap="round"/>
      </svg>`
    },
    {
      id: 'vintage-hoodie',
      name: '洗白社团卫衣',
      category: '衣物',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200" width="240" height="200" fill="none">
        <ellipse cx="120" cy="166" rx="64" ry="7" fill="#D9E2E6"/>
        <path d="M92 44 C98 34, 142 34, 148 44 C152 52, 148 64, 140 68 L100 68 C92 64, 88 52, 92 44 Z" fill="#E3EAED" stroke="#1C1B18" stroke-width="1.4" stroke-linejoin="round"/>
        <path d="M98 52 C106 46, 134 46, 142 52" stroke="#1C1B18" stroke-width="1" stroke-opacity="0.5"/>
        <path d="M94 64 L66 76 L46 132 L64 139 L80 98 L80 156 L160 156 L160 98 L176 139 L194 132 L174 76 L146 64" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M100 66 C108 75, 132 75, 140 66" stroke="#1C1B18" stroke-width="1.3"/>
        <path d="M112 72 L110 95" stroke="#5E7380" stroke-width="1.2" stroke-linecap="round"/>
        <path d="M128 72 L130 98" stroke="#5E7380" stroke-width="1.2" stroke-linecap="round"/>
        <circle cx="110" cy="96" r="1.4" fill="#5E7380"/>
        <circle cx="130" cy="99" r="1.4" fill="#5E7380"/>
        <path d="M94 126 L146 126 L151 146 L89 146 Z" fill="#E7EEF0" stroke="#1C1B18" stroke-width="1.1" stroke-linejoin="round"/>
        <line x1="80" y1="149" x2="160" y2="149" stroke="#1C1B18" stroke-width="1" stroke-opacity="0.45"/>
        <line x1="49" y1="126" x2="66" y2="132" stroke="#1C1B18" stroke-width="1" stroke-opacity="0.45"/>
        <line x1="174" y1="132" x2="191" y2="126" stroke="#1C1B18" stroke-width="1" stroke-opacity="0.45"/>
        <rect x="103" y="90" width="34" height="16" rx="1" stroke="#B83B28" stroke-width="0.9" stroke-dasharray="2.5 2" stroke-opacity="0.68"/>
        <line x1="109" y1="98" x2="131" y2="98" stroke="#1C1B18" stroke-width="1" stroke-opacity="0.42"/>
      </svg>`
    },
    {
      id: 'folding-umbrella',
      name: '雨季折叠伞',
      category: '器物',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200" width="240" height="200" fill="none">
        <ellipse cx="120" cy="166" rx="56" ry="7" fill="#D9E2E6"/>
        <path d="M62 42 L58 50" stroke="#5E7380" stroke-width="1.1" stroke-linecap="round" stroke-opacity="0.6"/>
        <path d="M178 36 L174 45" stroke="#5E7380" stroke-width="1.1" stroke-linecap="round" stroke-opacity="0.6"/>
        <path d="M192 60 L189 67" stroke="#5E7380" stroke-width="1" stroke-linecap="round" stroke-opacity="0.45"/>
        <path d="M52 104 C56 62, 86 42, 120 42 C154 42, 184 62, 188 104 C177 96, 165 96, 154 104 C143 96, 131 96, 120 104 C109 96, 97 96, 86 104 C75 96, 63 96, 52 104 Z" fill="#CFDCE6" stroke="#1C1B18" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M120 42 C102 52, 90 74, 86 104" stroke="#1C1B18" stroke-width="1" stroke-opacity="0.55"/>
        <path d="M120 42 C138 52, 150 74, 154 104" stroke="#1C1B18" stroke-width="1" stroke-opacity="0.55"/>
        <path d="M120 42 L120 104" stroke="#1C1B18" stroke-width="1" stroke-opacity="0.55"/>
        <path d="M120 42 C132 50, 146 68, 154 104 C165 96, 177 96, 188 104 C184 62, 154 42, 120 42 Z" fill="#5E7380" fill-opacity="0.34"/>
        <line x1="120" y1="33" x2="120" y2="42" stroke="#1C1B18" stroke-width="1.6" stroke-linecap="round"/>
        <line x1="120" y1="104" x2="120" y2="148" stroke="#1C1B18" stroke-width="1.6"/>
        <path d="M120 148 L120 156 C120 164, 108 164, 108 156 L108 151" stroke="#5E7380" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M120 132 C129 135, 135 142, 131 148 C128 152, 123 148, 120 142" stroke="#B83B28" stroke-width="1.1" stroke-linecap="round" stroke-opacity="0.78"/>
      </svg>`
    },
    {
      id: 'annotated-notebook',
      name: '批注旧笔记本',
      category: '纸墨',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200" width="240" height="200" fill="none">
        <ellipse cx="120" cy="158" rx="82" ry="8" fill="#D9E2E6"/>
        <path d="M40 58 C66 52, 96 54, 120 66 C144 54, 174 52, 200 58 L200 146 C174 140, 144 142, 120 154 C96 142, 66 140, 40 146 Z" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M40 146 L40 152 C66 146, 96 148, 120 159 C144 148, 174 146, 200 152 L200 146" stroke="#1C1B18" stroke-width="1.1" stroke-opacity="0.55"/>
        <line x1="120" y1="66" x2="120" y2="154" stroke="#1C1B18" stroke-width="1.3"/>
        <g stroke="#1C1B18" stroke-width="0.95" stroke-opacity="0.38" stroke-linecap="round">
          <line x1="54" y1="76" x2="106" y2="79"/>
          <line x1="54" y1="88" x2="102" y2="91"/>
          <line x1="54" y1="100" x2="108" y2="103"/>
          <line x1="54" y1="112" x2="96" y2="115"/>
          <line x1="54" y1="124" x2="104" y2="127"/>
          <line x1="134" y1="79" x2="184" y2="76"/>
          <line x1="134" y1="91" x2="178" y2="88"/>
          <line x1="134" y1="103" x2="186" y2="100"/>
          <line x1="134" y1="115" x2="170" y2="112"/>
        </g>
        <path d="M56 100 L92 102" stroke="#B83B28" stroke-width="1.3" stroke-opacity="0.72"/>
        <circle cx="176" cy="126" r="6" stroke="#5E7380" stroke-width="1.1" stroke-dasharray="2 2"/>
        <path d="M126 151 L126 171 L131 166 L136 171 L136 149" fill="#B83B28" fill-opacity="0.82"/>
        <path d="M150 136 L194 94 L199 99 L155 141 L147 143 Z" fill="#E3EAED" stroke="#1C1B18" stroke-width="1.3" stroke-linejoin="round"/>
        <line x1="184" y1="104" x2="189" y2="109" stroke="#5E7380" stroke-width="1.3"/>
      </svg>`
    },
    {
      id: 'canvas-tote',
      name: '通勤帆布袋',
      category: '衣物',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200" width="240" height="200" fill="none">
        <ellipse cx="120" cy="166" rx="56" ry="7" fill="#D9E2E6"/>
        <path d="M94 74 L94 48 C94 34, 146 34, 146 48 L146 74" stroke="#1C1B18" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M101 74 L101 51 C101 41, 139 41, 139 51 L139 74" stroke="#1C1B18" stroke-width="1.1" stroke-opacity="0.5"/>
        <path d="M72 74 L168 74 L173 158 C173 161, 170 163, 167 163 L73 163 C70 163, 67 161, 67 158 Z" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.5" stroke-linejoin="round"/>
        <line x1="71" y1="84" x2="169" y2="84" stroke="#1C1B18" stroke-width="0.95" stroke-dasharray="3 2.5" stroke-opacity="0.45"/>
        <rect x="94" y="102" width="52" height="36" fill="#E7EEF0" stroke="#1C1B18" stroke-width="1.1"/>
        <path d="M80 144 C95 141, 108 148, 124 146" stroke="#1C1B18" stroke-width="0.9" stroke-opacity="0.3" stroke-linecap="round"/>
        <circle cx="152" cy="96" r="5" fill="#B83B28" fill-opacity="0.82"/>
        <circle cx="152" cy="96" r="2" fill="#F7F9F9"/>
        <line x1="104" y1="116" x2="136" y2="116" stroke="#5E7380" stroke-width="1.1"/>
        <line x1="110" y1="124" x2="130" y2="124" stroke="#1C1B18" stroke-width="0.9" stroke-opacity="0.4"/>
      </svg>`
    },
    {
      id: 'desk-lamp',
      name: '深夜书桌台灯',
      category: '器物',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200" width="240" height="200" fill="none">
        <ellipse cx="124" cy="164" rx="64" ry="8" fill="#D9E2E6"/>
        <path d="M138 92 L182 154 L112 154 Z" fill="#E3EAED" fill-opacity="0.58"/>
        <path d="M74 162 L134 162 C134 152, 122 146, 104 146 C86 146, 74 152, 74 162 Z" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.5" stroke-linejoin="round"/>
        <line x1="98" y1="146" x2="78" y2="96" stroke="#1C1B18" stroke-width="1.8" stroke-linecap="round"/>
        <line x1="78" y1="96" x2="128" y2="62" stroke="#1C1B18" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="78" cy="96" r="4.5" fill="#F7F9F9" stroke="#5E7380" stroke-width="1.5"/>
        <circle cx="128" cy="62" r="4" fill="#F7F9F9" stroke="#5E7380" stroke-width="1.4"/>
        <path d="M126 65 L146 58 L166 90 L132 102 Z" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.5" stroke-linejoin="round"/>
        <ellipse cx="149" cy="96" rx="18" ry="6" transform="rotate(-19 149 96)" fill="#E7EEF0" stroke="#1C1B18" stroke-width="1.2"/>
        <circle cx="150" cy="96" r="4" fill="#B83B28" fill-opacity="0.72"/>
        <line x1="88" y1="154" x2="120" y2="154" stroke="#1C1B18" stroke-width="0.9" stroke-opacity="0.35"/>
      </svg>`
    },
    {
      id: 'wired-earphones',
      name: '旧有线耳机',
      category: '数码',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200" width="240" height="200" fill="none">
        <ellipse cx="120" cy="166" rx="72" ry="7" fill="#D9E2E6"/>
        <path d="M86 92 C78 118, 104 124, 112 142 C120 158, 146 156, 150 140 C154 124, 136 118, 142 100" stroke="#1C1B18" stroke-width="1.35" stroke-linecap="round"/>
        <path d="M142 100 C150 112, 168 116, 174 128" stroke="#1C1B18" stroke-width="1.25" stroke-linecap="round"/>
        <circle cx="74" cy="84" r="24" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.5"/>
        <circle cx="74" cy="84" r="13" fill="#E7EEF0" stroke="#1C1B18" stroke-width="1.1"/>
        <circle cx="74" cy="84" r="4.5" fill="#1C1B18" fill-opacity="0.78"/>
        <path d="M64 76 A12 12 0 0 1 82 74" stroke="#F7F9F9" stroke-width="1.4" stroke-linecap="round"/>
        <circle cx="158" cy="96" r="22" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.5"/>
        <circle cx="158" cy="96" r="12" fill="#E7EEF0" stroke="#1C1B18" stroke-width="1.1"/>
        <circle cx="158" cy="96" r="4" fill="#B83B28" fill-opacity="0.85"/>
        <rect x="168" y="124" width="12" height="24" rx="2" fill="#E3EAED" stroke="#1C1B18" stroke-width="1.2"/>
        <rect x="170.5" y="146" width="7" height="12" rx="1.2" fill="#5E7380"/>
        <line x1="171" y1="150" x2="177" y2="150" stroke="#1C1B18" stroke-width="0.7" stroke-opacity="0.45"/>
        <line x1="171" y1="154" x2="177" y2="154" stroke="#1C1B18" stroke-width="0.7" stroke-opacity="0.45"/>
      </svg>`
    },
    {
      id: 'retired-phone',
      name: '退役旧手机',
      category: '数码',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200" width="240" height="200" fill="none">
        <ellipse cx="120" cy="170" rx="46" ry="7" fill="#D9E2E6"/>
        <rect x="78" y="28" width="84" height="140" rx="14" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.5"/>
        <rect x="86" y="42" width="68" height="96" rx="4" fill="#E7EEF0" stroke="#1C1B18" stroke-width="1.05"/>
        <line x1="108" y1="36" x2="132" y2="36" stroke="#1C1B18" stroke-width="1.3" stroke-linecap="round"/>
        <circle cx="120" cy="152" r="8" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.3"/>
        <circle cx="120" cy="152" r="3" stroke="#5E7380" stroke-width="1.1"/>
        <path d="M96 58 H142 M96 72 H128 M96 86 H136" stroke="#1C1B18" stroke-width="1" stroke-opacity="0.35" stroke-linecap="round"/>
        <rect x="96" y="100" width="22" height="16" rx="2" fill="#E3EAED" stroke="#1C1B18" stroke-width="0.9" stroke-opacity="0.7"/>
        <path d="M146 42 L154 50 L146 50 Z" fill="#B83B28" fill-opacity="0.8"/>
        <circle cx="112" cy="108" r="1.3" fill="#5E7380"/>
      </svg>`
    },
    {
      id: 'fountain-pen',
      name: '漏墨钢笔',
      category: '纸墨',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200" width="240" height="200" fill="none">
        <ellipse cx="120" cy="164" rx="70" ry="8" fill="#D9E2E6"/>
        <g transform="rotate(-32 118 108)">
          <rect x="28" y="96" width="42" height="26" rx="8" fill="#E7EEF0" stroke="#1C1B18" stroke-width="1.5"/>
          <path d="M40 96 V82 H50" stroke="#1C1B18" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>
          <rect x="66" y="96" width="10" height="26" fill="#5E7380"/>
          <rect x="76" y="99" width="78" height="20" rx="2" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.45"/>
          <path d="M154 99 L188 109 L154 119 Z" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.4" stroke-linejoin="round"/>
          <line x1="162" y1="109" x2="182" y2="109" stroke="#1C1B18" stroke-width="0.9"/>
          <path d="M168 103 L178 109 L168 115" stroke="#1C1B18" stroke-width="0.8" fill="none"/>
        </g>
        <path d="M168 132 C176 142, 168 154, 156 150 C162 140, 162 132, 168 132 Z" fill="#B83B28" fill-opacity="0.78"/>
        <circle cx="154" cy="154" r="2.4" fill="#B83B28" fill-opacity="0.5"/>
      </svg>`
    },
    {
      id: 'dog-eared-book',
      name: '卷边旧书',
      category: '纸墨',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200" width="240" height="200" fill="none">
        <ellipse cx="120" cy="168" rx="72" ry="7" fill="#D9E2E6"/>
        <path d="M86 52 H168 V150 H86 Z" fill="#E7EEF0" stroke="#1C1B18" stroke-width="1.3"/>
        <g stroke="#1C1B18" stroke-width="0.75" stroke-opacity="0.45">
          <line x1="168" y1="64" x2="160" y2="64"/>
          <line x1="168" y1="74" x2="160" y2="74"/>
          <line x1="168" y1="84" x2="160" y2="84"/>
          <line x1="168" y1="94" x2="160" y2="94"/>
          <line x1="168" y1="104" x2="160" y2="104"/>
          <line x1="168" y1="114" x2="160" y2="114"/>
          <line x1="168" y1="124" x2="160" y2="124"/>
          <line x1="168" y1="134" x2="160" y2="134"/>
        </g>
        <path d="M64 44 H150 V146 H64 Z" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.5"/>
        <path d="M64 44 H80 V146 H64 Z" fill="#D5E0E4" stroke="#1C1B18" stroke-width="1.3"/>
        <path d="M124 44 L150 44 L150 70 Z" fill="#E3EAED" stroke="#1C1B18" stroke-width="1.1" stroke-linejoin="round"/>
        <path d="M96 44 V112 L104 100 L112 116 L112 58" fill="#B83B28" fill-opacity="0.86"/>
        <line x1="92" y1="78" x2="132" y2="78" stroke="#1C1B18" stroke-width="1.05" stroke-opacity="0.4"/>
        <line x1="92" y1="92" x2="136" y2="92" stroke="#5E7380" stroke-width="1.25"/>
        <line x1="92" y1="106" x2="124" y2="106" stroke="#1C1B18" stroke-width="1" stroke-opacity="0.3"/>
      </svg>`
    },
    {
      id: 'stopped-watch',
      name: '停走的手表',
      category: '纪念',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200" width="240" height="200" fill="none">
        <ellipse cx="120" cy="168" rx="58" ry="7" fill="#D9E2E6"/>
        <path d="M86 78 C78 78, 70 70, 74 58 C78 46, 96 44, 100 56 L104 74" fill="#E3EAED" stroke="#1C1B18" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M154 78 C162 78, 170 70, 166 58 C162 46, 144 44, 140 56 L136 74" fill="#E3EAED" stroke="#1C1B18" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M92 128 C84 128, 76 138, 80 150 C84 160, 100 162, 106 150 L110 132" fill="#E3EAED" stroke="#1C1B18" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M148 128 C156 128, 164 138, 160 150 C156 160, 140 162, 134 150 L130 132" fill="#E3EAED" stroke="#1C1B18" stroke-width="1.3" stroke-linejoin="round"/>
        <circle cx="120" cy="104" r="40" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.6"/>
        <circle cx="120" cy="104" r="34" fill="#E7EEF0" stroke="#1C1B18" stroke-width="0.9" stroke-opacity="0.45"/>
        <g stroke="#1C1B18" stroke-width="1.3" stroke-linecap="round">
          <line x1="120" y1="74" x2="120" y2="80"/>
          <line x1="120" y1="128" x2="120" y2="134"/>
          <line x1="90" y1="104" x2="96" y2="104"/>
          <line x1="144" y1="104" x2="150" y2="104"/>
        </g>
        <line x1="120" y1="104" x2="120" y2="86" stroke="#1C1B18" stroke-width="1.6" stroke-linecap="round"/>
        <line x1="120" y1="104" x2="136" y2="112" stroke="#1C1B18" stroke-width="1.5" stroke-linecap="round"/>
        <line x1="120" y1="104" x2="108" y2="120" stroke="#B83B28" stroke-width="1.15" stroke-linecap="round"/>
        <circle cx="120" cy="104" r="2.4" fill="#5E7380"/>
        <rect x="156" y="100" width="8" height="8" rx="1.5" fill="#5E7380" stroke="#1C1B18" stroke-width="0.8"/>
      </svg>`
    },
    {
      id: 'house-key',
      name: '旧门钥匙',
      category: '纪念',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200" width="240" height="200" fill="none">
        <ellipse cx="120" cy="166" rx="64" ry="7" fill="#D9E2E6"/>
        <circle cx="108" cy="58" r="16" fill="none" stroke="#1C1B18" stroke-width="1.6"/>
        <circle cx="108" cy="58" r="6" fill="#E7EEF0" stroke="#5E7380" stroke-width="1.2"/>
        <path d="M92 70 L78 96" stroke="#1C1B18" stroke-width="1.5" stroke-linecap="round"/>
        <circle cx="74" cy="104" r="18" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.5"/>
        <circle cx="74" cy="104" r="7" fill="none" stroke="#1C1B18" stroke-width="1.2"/>
        <path d="M88 116 L132 148" stroke="#1C1B18" stroke-width="5" stroke-linecap="round"/>
        <path d="M88 116 L132 148" stroke="#F7F9F9" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M118 138 L128 132 M124 146 L136 140" stroke="#1C1B18" stroke-width="1.6" stroke-linecap="round"/>
        <circle cx="150" cy="78" r="15" fill="#E3EAED" stroke="#5E7380" stroke-width="1.5"/>
        <circle cx="150" cy="78" r="5.5" fill="none" stroke="#1C1B18" stroke-width="1.15"/>
        <path d="M160 90 L196 118" stroke="#1C1B18" stroke-width="4.5" stroke-linecap="round"/>
        <path d="M160 90 L196 118" stroke="#E7EEF0" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M184 108 L194 102 M190 116 L202 110" stroke="#1C1B18" stroke-width="1.5" stroke-linecap="round"/>
      </svg>`
    },
    {
      id: 'worn-cap',
      name: '洗旧球帽',
      category: '衣物',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200" width="240" height="200" fill="none">
        <ellipse cx="118" cy="162" rx="72" ry="7" fill="#D9E2E6"/>
        <path d="M108 118 C120 104, 168 96, 196 112 C200 116, 196 126, 186 130 C156 142, 122 136, 108 124 Z" fill="#E7EEF0" stroke="#1C1B18" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M132 118 C156 112, 180 114, 190 122" stroke="#1C1B18" stroke-width="0.9" stroke-opacity="0.4"/>
        <path d="M58 124 C58 72, 146 64, 154 124 Z" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M86 78 C92 104, 96 118, 98 124" stroke="#1C1B18" stroke-width="1" stroke-opacity="0.45"/>
        <path d="M118 70 C120 98, 122 114, 124 124" stroke="#1C1B18" stroke-width="1" stroke-opacity="0.45"/>
        <path d="M106 124 H154" stroke="#1C1B18" stroke-width="1.2"/>
        <circle cx="104" cy="80" r="4" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.2"/>
        <path d="M70 108 C82 102, 92 108, 96 118" fill="#B83B28" fill-opacity="0.55"/>
        <path d="M126 112 H176" stroke="#5E7380" stroke-width="1.3" stroke-linecap="round"/>
      </svg>`
    },
    {
      id: 'alarm-clock',
      name: '走慢的闹钟',
      category: '器物',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200" width="240" height="200" fill="none">
        <ellipse cx="120" cy="168" rx="62" ry="7" fill="#D9E2E6"/>
        <circle cx="86" cy="58" r="16" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.45"/>
        <circle cx="154" cy="58" r="16" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.45"/>
        <path d="M98 50 C108 40, 132 40, 142 50" stroke="#1C1B18" stroke-width="1.5" stroke-linecap="round"/>
        <circle cx="86" cy="58" r="6" stroke="#5E7380" stroke-width="1.1"/>
        <circle cx="154" cy="58" r="6" stroke="#5E7380" stroke-width="1.1"/>
        <circle cx="120" cy="112" r="46" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.6"/>
        <circle cx="120" cy="112" r="38" fill="#E7EEF0" stroke="#1C1B18" stroke-width="0.9" stroke-opacity="0.4"/>
        <g stroke="#1C1B18" stroke-width="1.4" stroke-linecap="round">
          <line x1="120" y1="80" x2="120" y2="86"/>
          <line x1="120" y1="138" x2="120" y2="144"/>
          <line x1="88" y1="112" x2="94" y2="112"/>
          <line x1="146" y1="112" x2="152" y2="112"/>
        </g>
        <line x1="120" y1="112" x2="120" y2="92" stroke="#1C1B18" stroke-width="1.7" stroke-linecap="round"/>
        <line x1="120" y1="112" x2="138" y2="122" stroke="#1C1B18" stroke-width="1.5" stroke-linecap="round"/>
        <circle cx="120" cy="112" r="2.6" fill="#B83B28"/>
        <path d="M86 150 L78 164" stroke="#1C1B18" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M154 150 L162 164" stroke="#1C1B18" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M74 164 H90 M150 164 H166" stroke="#1C1B18" stroke-width="1.6" stroke-linecap="round"/>
        <path d="M154 70 L166 60" stroke="#5E7380" stroke-width="1.4" stroke-linecap="round"/>
        <circle cx="168" cy="58" r="2" fill="#5E7380"/>
      </svg>`
    },
    {
      id: 'chipped-bowl',
      name: '缺口汤碗',
      category: '厨具',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200" width="240" height="200" fill="none">
        <ellipse cx="112" cy="166" rx="62" ry="7" fill="#D9E2E6"/>
        <path d="M48 92 C48 132, 72 152, 112 152 C152 152, 176 132, 176 92 Z" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.5"/>
        <ellipse cx="112" cy="92" rx="64" ry="16" fill="#E7EEF0" stroke="#1C1B18" stroke-width="1.5"/>
        <ellipse cx="112" cy="92" rx="46" ry="10" fill="#E3EAED" stroke="#1C1B18" stroke-width="0.9" stroke-opacity="0.45"/>
        <path d="M158 84 L174 78 L168 96 Z" fill="#F7F9F9" stroke="#B83B28" stroke-width="1.3" stroke-linejoin="round"/>
        <path d="M168 118 C188 112, 198 124, 186 138 C176 148, 160 142, 162 130" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.35" stroke-linejoin="round"/>
        <line x1="176" y1="128" x2="190" y2="134" stroke="#5E7380" stroke-width="1.2" stroke-linecap="round"/>
      </svg>`
    },
    {
      id: 'wooden-spatula',
      name: '旧木锅铲',
      category: '厨具',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200" width="240" height="200" fill="none">
        <ellipse cx="120" cy="170" rx="36" ry="7" fill="#D9E2E6"/>
        <rect x="110" y="28" width="16" height="78" rx="6" fill="#E3EAED" stroke="#1C1B18" stroke-width="1.4"/>
        <circle cx="118" cy="48" r="3" fill="#5E7380"/>
        <path d="M78 102 H158 C164 102, 168 108, 166 114 L150 156 H86 L70 114 C68 108, 72 102, 78 102 Z" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M146 148 L158 156 L148 158 Z" fill="#B83B28" fill-opacity="0.75"/>
        <line x1="96" y1="124" x2="140" y2="124" stroke="#1C1B18" stroke-width="0.8" stroke-opacity="0.3"/>
      </svg>`
    },
    {
      id: 'mended-doll',
      name: '缝补旧玩偶',
      category: '玩具',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200" width="240" height="200" fill="none">
        <ellipse cx="120" cy="168" rx="48" ry="7" fill="#D9E2E6"/>
        <circle cx="78" cy="62" r="14" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.4"/>
        <circle cx="162" cy="62" r="14" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.4"/>
        <path d="M70 58 L74 68 M82 56 L78 66" stroke="#B83B28" stroke-width="1.2" stroke-linecap="round"/>
        <circle cx="120" cy="78" r="32" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.5"/>
        <circle cx="108" cy="76" r="2.4" fill="#1C1B18"/>
        <circle cx="132" cy="76" r="3.2" fill="#5E7380" stroke="#1C1B18" stroke-width="0.8"/>
        <path d="M110 90 Q120 96 130 90" stroke="#1C1B18" stroke-width="1.2" fill="none" stroke-linecap="round"/>
        <path d="M88 108 H152 C158 108, 162 116, 158 128 L148 158 H92 L82 128 C78 116, 82 108, 88 108 Z" fill="#E7EEF0" stroke="#1C1B18" stroke-width="1.5" stroke-linejoin="round"/>
        <path d="M86 118 C70 124, 66 140, 78 146" stroke="#1C1B18" stroke-width="1.4" fill="none" stroke-linecap="round"/>
        <path d="M154 118 C170 124, 174 140, 162 146" stroke="#1C1B18" stroke-width="1.4" fill="none" stroke-linecap="round"/>
        <path d="M96 128 H144" stroke="#B83B28" stroke-width="1.15" stroke-dasharray="3 2"/>
      </svg>`
    },
    {
      id: 'faded-blocks',
      name: '褪色积木',
      category: '玩具',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200" width="240" height="200" fill="none">
        <ellipse cx="120" cy="168" rx="70" ry="7" fill="#D9E2E6"/>
        <rect x="58" y="118" width="124" height="40" rx="3" fill="#E7EEF0" stroke="#1C1B18" stroke-width="1.45"/>
        <rect x="78" y="82" width="96" height="36" rx="3" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.45"/>
        <rect x="96" y="50" width="64" height="32" rx="3" fill="#E3EAED" stroke="#1C1B18" stroke-width="1.45"/>
        <path d="M148 50 L160 50 L160 62 Z" fill="#B83B28" fill-opacity="0.8"/>
        <circle cx="112" cy="66" r="4" stroke="#5E7380" stroke-width="1.2"/>
        <circle cx="108" cy="100" r="3" fill="#1C1B18" fill-opacity="0.2"/>
        <circle cx="126" cy="100" r="3" fill="#1C1B18" fill-opacity="0.2"/>
        <line x1="86" y1="138" x2="150" y2="138" stroke="#1C1B18" stroke-width="0.9" stroke-opacity="0.35"/>
      </svg>`
    },
    {
      id: 'scuffed-suitcase',
      name: '磕角旅行箱',
      category: '出行',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200" width="240" height="200" fill="none">
        <ellipse cx="120" cy="168" rx="58" ry="7" fill="#D9E2E6"/>
        <path d="M96 42 H144 V58 H96 Z" fill="none" stroke="#1C1B18" stroke-width="1.5"/>
        <rect x="64" y="58" width="112" height="100" rx="8" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.5"/>
        <line x1="64" y1="92" x2="176" y2="92" stroke="#5E7380" stroke-width="1.4"/>
        <line x1="64" y1="126" x2="176" y2="126" stroke="#1C1B18" stroke-width="0.9" stroke-opacity="0.35"/>
        <rect x="108" y="104" width="24" height="16" rx="3" fill="#E3EAED" stroke="#1C1B18" stroke-width="1.15"/>
        <path d="M156 138 L176 138 L176 158 L160 158 Z" fill="#B83B28" fill-opacity="0.72"/>
        <circle cx="86" cy="160" r="5" fill="#1C1B18" fill-opacity="0.75"/>
        <circle cx="154" cy="160" r="5" fill="#1C1B18" fill-opacity="0.75"/>
      </svg>`
    },
    {
      id: 'bicycle-bell',
      name: '单车铃',
      category: '出行',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200" width="240" height="200" fill="none">
        <ellipse cx="112" cy="166" rx="58" ry="7" fill="#D9E2E6"/>
        <path d="M62 118 C62 78, 92 58, 124 58 C156 58, 186 78, 186 118 Z" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.5"/>
        <path d="M74 118 C78 92, 98 76, 124 76 C150 76, 170 92, 174 118" stroke="#1C1B18" stroke-width="1" stroke-opacity="0.4"/>
        <ellipse cx="124" cy="118" rx="62" ry="12" fill="#E7EEF0" stroke="#1C1B18" stroke-width="1.4"/>
        <circle cx="124" cy="96" r="8" fill="#E3EAED" stroke="#5E7380" stroke-width="1.3"/>
        <path d="M168 96 H196" stroke="#1C1B18" stroke-width="1.6" stroke-linecap="round"/>
        <circle cx="196" cy="96" r="5" fill="#B83B28" fill-opacity="0.85"/>
        <path d="M108 132 H92 V154" stroke="#1C1B18" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M140 132 H156 V154" stroke="#1C1B18" stroke-width="1.5" stroke-linecap="round"/>
      </svg>`
    },
    {
      id: 'worn-paddle',
      name: '旧球拍',
      category: '运动',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200" width="240" height="200" fill="none">
        <ellipse cx="120" cy="170" rx="28" ry="6" fill="#D9E2E6"/>
        <ellipse cx="120" cy="86" rx="52" ry="58" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.5"/>
        <ellipse cx="120" cy="86" rx="40" ry="46" fill="#E7EEF0" stroke="#1C1B18" stroke-width="1"/>
        <path d="M96 70 C110 86, 112 104, 98 118 M144 70 C130 86, 128 104, 142 118 M108 58 C120 78, 122 100, 112 124 M132 58 C120 78, 118 100, 128 124" stroke="#1C1B18" stroke-width="0.8" stroke-opacity="0.4" fill="none"/>
        <rect x="108" y="136" width="24" height="28" rx="4" fill="#E3EAED" stroke="#1C1B18" stroke-width="1.4"/>
        <line x1="112" y1="148" x2="128" y2="148" stroke="#5E7380" stroke-width="1.2"/>
        <path d="M156 52 L168 44 L164 64 Z" fill="#B83B28" fill-opacity="0.75"/>
      </svg>`
    },
    {
      id: 'slack-rope',
      name: '跳松的绳',
      category: '运动',
      svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 200" width="240" height="200" fill="none">
        <ellipse cx="120" cy="168" rx="78" ry="7" fill="#D9E2E6"/>
        <rect x="36" y="78" width="18" height="46" rx="6" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.4"/>
        <rect x="186" y="78" width="18" height="46" rx="6" fill="#F7F9F9" stroke="#1C1B18" stroke-width="1.4"/>
        <line x1="42" y1="92" x2="48" y2="92" stroke="#5E7380" stroke-width="1.2"/>
        <line x1="192" y1="92" x2="198" y2="92" stroke="#5E7380" stroke-width="1.2"/>
        <path d="M54 96 C80 150, 160 152, 186 96" stroke="#1C1B18" stroke-width="1.7" fill="none" stroke-linecap="round"/>
        <path d="M168 128 C176 124, 182 132, 174 136" stroke="#B83B28" stroke-width="1.3" fill="none" stroke-linecap="round"/>
      </svg>`
    }
  ];

  const DEFAULT_EXHIBITS = [
    {
      id: 'builtin-001',
      catalogNo: 'NO.001',
      name: '陪我搬过四次家的白搪瓷杯',
      category: '器物',
      startYear: 2018,
      endYear: 2025,
      destination: '安心告别',
      illustrationId: 'enamel-mug',
      photoDataUrl: null,
      highlight:
        '第一次独自租在没有电梯的六楼隔断间，冬夜写完方案后总拿它接满滚水暖手。后来辗转城南、桥西与江边，杯口磕掉了两块白瓷，露出深蓝的铁底，却总在拆开搬家纸箱的第一个晚上替我接满热茶。',
      eulogy:
        '你装过凌晨两点的速溶咖啡、发烧时的温盐水，也装过许多刚搬完家坐在地板上的夜晚。杯底已经有了洗不掉的茶渍，今天请你好好歇下，往后的路我会带着这份温热继续走。',
      tributes: 38,
      isBuiltIn: true,
      retiredAt: '2025-11-12'
    },
    {
      id: 'builtin-002',
      catalogNo: 'NO.002',
      name: '磨平了键帽的第一把机械键盘',
      category: '数码',
      startYear: 2019,
      endYear: 2025,
      destination: '环保回收',
      illustrationId: 'mechanical-keyboard',
      photoDataUrl: null,
      highlight:
        '用第一笔实习津贴买下的茶轴键盘。它陪我敲完毕业论文致谢，改过三十七版上线前的深夜代码，也在无数个下雨的周末让清脆的敲击声落满整个房间。',
      eulogy:
        '空格键和常用字母早就泛起了油光，连轴体也偶尔开始迟钝。谢谢你把那些慌张、灵光与笨拙的坚持，都一字一句翻译成了屏幕上的微光。辛苦了，老伙计。',
      tributes: 45,
      isBuiltIn: true,
      retiredAt: '2025-10-28'
    },
    {
      id: 'builtin-003',
      catalogNo: 'NO.003',
      name: '走慢三分钟的二手胶片相机',
      category: '纪念',
      startYear: 2020,
      endYear: 2025,
      destination: '转赠有缘人',
      illustrationId: 'film-camera',
      photoDataUrl: null,
      highlight:
        '在旧货市场淘来的旁轴相机，测光偶有偏差，快门却干脆清亮。它替我留住了海边逆光的风、外婆院子里最后一次盛开的石榴花，还有几卷忘了标注日期却让人一眼认出的秋天。',
      eulogy:
        '虽然慢门不再精准，但你教会了我按下快门前的三秒停顿。如今把你交给一位同样喜欢暗房冲扫的学妹，愿你在下一双眼睛里继续慢悠悠地定格好天气。',
      tributes: 52,
      isBuiltIn: true,
      retiredAt: '2025-09-19'
    },
    {
      id: 'builtin-004',
      catalogNo: 'NO.004',
      name: '洗得发白的大学社团卫衣',
      category: '衣物',
      startYear: 2017,
      endYear: 2024,
      destination: '慈善捐赠',
      illustrationId: 'vintage-hoodie',
      photoDataUrl: null,
      highlight:
        '大二秋天话剧社排练通宵后领到的团服，袖口沾过一点怎么也洗不净的舞台丙烯。从南操场的晚风穿到毕业后第一份工作的加班夜，套上它就觉得自己仍是二十岁。',
      eulogy:
        '胸口的丝网印字已经裂出了细小的纹路，棉布也变得像旧云朵一样柔软。青春不能一直穿在身上，但那些在礼堂后台大笑的夜晚，我会替你一直收好。',
      tributes: 29,
      isBuiltIn: true,
      retiredAt: '2024-12-03'
    },
    {
      id: 'builtin-005',
      catalogNo: 'NO.005',
      name: '陪过三个雨季的深蓝折叠伞',
      category: '器物',
      startYear: 2021,
      endYear: 2025,
      destination: '环保回收',
      illustrationId: 'folding-umbrella',
      photoDataUrl: null,
      highlight:
        '在梅雨季的地铁口随手买下的八骨伞，却意外撑过了三场台风过境的傍晚。好几次大风把伞骨吹翻，又在街角被我笨手笨脚掰回来，继续护着怀里的电脑包和半袋刚买的面包。',
      eulogy:
        '有一根伞骨终于撑不住折断了。谢谢你替我挡下过那么多场突如其来的大雨和没带外套的狼狈黄昏，这一次，换我把你收进干燥安静的盒子里。',
      tributes: 31,
      isBuiltIn: true,
      retiredAt: '2025-08-14'
    },
    {
      id: 'builtin-006',
      catalogNo: 'NO.006',
      name: '写满批注的布面旧笔记本',
      category: '纸墨',
      startYear: 2022,
      endYear: 2025,
      destination: '安心告别',
      illustrationId: 'annotated-notebook',
      photoDataUrl: null,
      highlight:
        '一百八十页道林纸，前半本是读书摘录与凌乱的旅行车票，中间夹着两张干枯的银杏叶，后半本写满转行前后的自我对话与划掉又重写的清单。',
      eulogy:
        '写到最后一页的右下角时，忽然发现三年前困扰自己的问题早就不声不响地有了答案。合上封面的那一刻不是结束，是把这一程的重量妥帖归档。',
      tributes: 44,
      isBuiltIn: true,
      retiredAt: '2025-07-02'
    }
  ];

  function getIllustrationById(id) {
    return ILLUSTRATIONS.find((item) => item.id === id) || ILLUSTRATIONS[0];
  }

  function svgToDataUrl(svgString) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svgString.trim());
  }

  function computeServiceDuration(startYear, endYear) {
    const start = Number(startYear);
    const end = Number(endYear);
    if (!Number.isFinite(start) || !Number.isFinite(end)) {
      return { years: 1, approxDays: 365, yearsLabel: '1 年', daysLabel: '约 365 天' };
    }
    const diff = Math.max(0, end - start);
    if (diff === 0) {
      return {
        years: 1,
        rawYears: 0,
        approxDays: 180,
        yearsLabel: '不足 1 年',
        daysLabel: '约 180 个日夜'
      };
    }
    const approxDays = Math.round(diff * 365.25);
    return {
      years: diff,
      rawYears: diff,
      approxDays,
      yearsLabel: `${diff} 年`,
      daysLabel: `约 ${approxDays.toLocaleString('zh-CN')} 个日夜`
    };
  }

  function formatCatalogNo(seq) {
    return `NO.${String(seq).padStart(3, '0')}`;
  }

  global.MuseumCatalog = {
    CATEGORIES,
    DESTINATIONS,
    ILLUSTRATIONS,
    DEFAULT_EXHIBITS,
    getIllustrationById,
    svgToDataUrl,
    computeServiceDuration,
    formatCatalogNo
  };
})(typeof window !== 'undefined' ? window : globalThis);
