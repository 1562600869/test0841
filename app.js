const STORAGE_KEY = 'embroidery_works';
const STAGES = ['起稿', '转印', '绣制', '收边', '装裱'];
const PATTERN_TYPES = ['花卉', '动物', '风景', '人物', '几何', '其他'];
const STAGE_COLORS = {
    '起稿': '#3498db',
    '转印': '#9b59b6',
    '绣制': '#e67e22',
    '收边': '#1abc9c',
    '装裱': '#2ecc71',
    '已完成': '#27ae60',
    '未开始': '#ddd'
};
const COLOR_MAP = {
    '红色': '#e74c3c',
    '橙色': '#e67e22',
    '黄色': '#f1c40f',
    '绿色': '#2ecc71',
    '青色': '#1abc9c',
    '蓝色': '#3498db',
    '紫色': '#9b59b6',
    '粉色': '#fd79a8',
    '棕色': '#8b4513',
    '黑色': '#2c3e50',
    '白色': '#ecf0f1',
    '灰色': '#95a5a6',
    '金色': '#d4af37',
    '银色': '#c0c0c0'
};

let works = [];
let currentFilter = 'all';

function init() {
    loadData();
    setupEventListeners();
    render();
    setDefaultDates();
}

function setDefaultDates() {
    const today = new Date();
    const nextMonth = new Date();
    nextMonth.setMonth(nextMonth.getMonth() + 1);
    
    document.getElementById('startDate').value = formatDate(today);
    document.getElementById('endDate').value = formatDate(nextMonth);
}

function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

function loadData() {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
        try {
            works = JSON.parse(stored);
        } catch (e) {
            works = [];
        }
    }
}

function saveData() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(works));
}

function setupEventListeners() {
    document.getElementById('addBtn').addEventListener('click', openAddModal);
    
    document.querySelector('.close-btn').addEventListener('click', closeModal);
    
    document.getElementById('modal').addEventListener('click', (e) => {
        if (e.target.id === 'modal') closeModal();
    });
    
    document.getElementById('workForm').addEventListener('submit', handleFormSubmit);
    
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.dataset.filter;
            render();
        });
    });
    
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeModal();
    });
}

function openAddModal() {
    document.getElementById('modalTitle').textContent = '添加新作品';
    document.getElementById('workForm').reset();
    document.getElementById('workId').value = '';
    setDefaultDates();
    document.querySelectorAll('input[name="patternType"]').forEach(r => r.checked = false);
    document.querySelectorAll('input[name="status"][value="进行中"]').forEach(r => r.checked = true);
    document.querySelectorAll('#colorGroup input[type="checkbox"]').forEach(c => c.checked = false);
    document.getElementById('modal').classList.remove('hidden');
}

function openEditModal(id) {
    const work = works.find(w => w.id === id);
    if (!work) return;
    
    document.getElementById('modalTitle').textContent = '编辑作品';
    document.getElementById('workId').value = work.id;
    document.getElementById('workName').value = work.name;
    document.getElementById('width').value = work.width;
    document.getElementById('height').value = work.height;
    document.getElementById('startDate').value = work.startDate;
    document.getElementById('endDate').value = work.endDate;
    
    document.querySelectorAll('input[name="patternType"]').forEach(r => {
        r.checked = r.value === work.patternType;
    });
    
    document.querySelectorAll('input[name="status"]').forEach(r => {
        r.checked = r.value === work.status;
    });
    
    document.querySelectorAll('#colorGroup input[type="checkbox"]').forEach(c => {
        c.checked = work.colors.includes(c.value);
    });
    
    document.getElementById('modal').classList.remove('hidden');
}

function closeModal() {
    document.getElementById('modal').classList.add('hidden');
}

function handleFormSubmit(e) {
    e.preventDefault();
    
    const id = document.getElementById('workId').value;
    const name = document.getElementById('workName').value.trim();
    const patternType = document.querySelector('input[name="patternType"]:checked')?.value;
    const width = parseInt(document.getElementById('width').value);
    const height = parseInt(document.getElementById('height').value);
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;
    const status = document.querySelector('input[name="status"]:checked')?.value;
    
    const colors = Array.from(document.querySelectorAll('#colorGroup input[type="checkbox"]:checked'))
        .map(c => c.value);
    
    if (!name || !patternType || !width || !height || !startDate || !endDate || colors.length === 0) {
        alert('请填写所有必填项并至少选择一种线色');
        return;
    }
    
    if (new Date(endDate) <= new Date(startDate)) {
        alert('预计完成日期必须晚于开始日期');
        return;
    }
    
    if (!PATTERN_TYPES.includes(patternType)) {
        alert('图案类型必须是：' + PATTERN_TYPES.join('、'));
        return;
    }
    
    if (id) {
        const index = works.findIndex(w => w.id === id);
        if (index !== -1) {
            works[index] = {
                ...works[index],
                name,
                patternType,
                width,
                height,
                colors,
                startDate,
                endDate,
                status
            };
        }
    } else {
        const newWork = {
            id: Date.now().toString(),
            name,
            patternType,
            width,
            height,
            colors,
            startDate,
            endDate,
            status,
            currentStage: 0,
            createdAt: new Date().toISOString()
        };
        works.push(newWork);
    }
    
    saveData();
    closeModal();
    render();
}

function deleteWork(id) {
    if (!confirm('确定要删除这件作品吗？此操作不可恢复。')) return;
    works = works.filter(w => w.id !== id);
    saveData();
    render();
}

function advanceStage(id) {
    const work = works.find(w => w.id === id);
    if (!work) return;
    
    if (work.currentStage < STAGES.length) {
        work.currentStage++;
        if (work.currentStage === STAGES.length) {
            work.status = '已完成';
        }
        saveData();
        render();
    }
}

function goToStage(id, stageIndex) {
    const work = works.find(w => w.id === id);
    if (!work) return;
    
    if (stageIndex >= 0 && stageIndex <= STAGES.length) {
        work.currentStage = stageIndex;
        if (stageIndex === STAGES.length) {
            work.status = '已完成';
        } else if (work.status === '已完成') {
            work.status = '进行中';
        }
        saveData();
        render();
    }
}

function getFilteredWorks() {
    if (currentFilter === 'all') return works;
    return works.filter(w => w.status === currentFilter);
}

function render() {
    renderWorksList();
    renderGanttChart();
}

function renderWorksList() {
    const container = document.getElementById('worksList');
    const filteredWorks = getFilteredWorks();
    
    if (filteredWorks.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-state-icon">🧵</div>
                <div class="empty-state-text">
                    ${currentFilter === 'all' ? '还没有添加任何作品' : `没有"${currentFilter}"状态的作品`}<br>
                    点击上方按钮添加你的第一件刺绣作品吧！
                </div>
            </div>
        `;
        return;
    }
    
    container.innerHTML = filteredWorks.map(work => {
        const isCompleted = work.status === '已完成' || work.currentStage >= STAGES.length;
        const statusClass = work.status === '已完成' ? 'status-completed' : 
                           work.status === '暂停' ? 'status-paused' : '';
        
        return `
            <div class="work-card ${statusClass}">
                <div class="work-card-header">
                    <div class="work-card-title">${escapeHtml(work.name)}</div>
                    <span class="work-status-badge status-${work.status}">${work.status}</span>
                </div>
                
                <div class="work-card-info">
                    <div class="info-item">
                        <div class="info-label">图案类型</div>
                        <div class="info-value">${work.patternType}</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">绣布尺寸</div>
                        <div class="info-value">${work.width} × ${work.height} cm</div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">用线颜色</div>
                        <div class="color-tags">
                            ${work.colors.map(c => `
                                <span class="color-tag">
                                    <span class="color-tag-dot" style="background:${COLOR_MAP[c] || '#999'}"></span>
                                    ${c}
                                </span>
                            `).join('')}
                        </div>
                    </div>
                    <div class="info-item">
                        <div class="info-label">时间范围</div>
                        <div class="info-value">${formatDisplayDate(work.startDate)} ~ ${formatDisplayDate(work.endDate)}</div>
                    </div>
                </div>
                
                <div class="work-card-stages">
                    ${STAGES.map((stage, idx) => {
                        let btnClass = 'stage-btn';
                        let disabled = '';
                        
                        if (work.status === '已完成' || work.currentStage >= STAGES.length) {
                            btnClass += ' completed';
                            disabled = 'disabled';
                        } else if (idx < work.currentStage) {
                            btnClass += ' completed';
                        } else if (idx === work.currentStage) {
                            btnClass += ' current';
                        } else {
                            disabled = 'disabled';
                        }
                        
                        return `
                            <button class="${btnClass}" ${disabled} 
                                    onclick="${!disabled && idx <= work.currentStage ? `goToStage('${work.id}', ${idx})` : ''}">
                                ${stage}
                            </button>
                        `;
                    }).join('')}
                    <button class="stage-btn ${isCompleted ? 'completed' : ''}" 
                            ${isCompleted ? '' : 'disabled'}>
                        已完成
                    </button>
                </div>
                
                <div class="work-card-actions">
                    <button class="action-btn btn-edit" onclick="openEditModal('${work.id}')">✏️ 编辑</button>
                    <button class="action-btn" style="background:#9b59b6;color:white" 
                            ${work.status === '已完成' || work.currentStage >= STAGES.length ? 'disabled style="opacity:0.5;cursor:not-allowed;background:#95a5a6"' : ''}
                            onclick="advanceStage('${work.id}')">
                        ➡️ 推进到下一阶段
                    </button>
                    <button class="action-btn btn-delete" onclick="deleteWork('${work.id}')">🗑️ 删除</button>
                </div>
            </div>
        `;
    }).join('');
}

function formatDisplayDate(dateStr) {
    const date = new Date(dateStr);
    return `${date.getMonth() + 1}月${date.getDate()}日`;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function getDateRange(works) {
    if (works.length === 0) {
        const today = new Date();
        const start = new Date(today);
        start.setDate(start.getDate() - 30);
        const end = new Date(today);
        end.setDate(end.getDate() + 60);
        return { start, end, days: 90 };
    }
    
    let minDate = new Date(works[0].startDate);
    let maxDate = new Date(works[0].endDate);
    
    works.forEach(work => {
        const start = new Date(work.startDate);
        const end = new Date(work.endDate);
        if (start < minDate) minDate = start;
        if (end > maxDate) maxDate = end;
    });
    
    minDate.setDate(minDate.getDate() - 7);
    maxDate.setDate(maxDate.getDate() + 7);
    
    const days = Math.ceil((maxDate - minDate) / (1000 * 60 * 60 * 24));
    
    return { start: minDate, end: maxDate, days };
}

function renderGanttChart() {
    const canvas = document.getElementById('ganttCanvas');
    const ctx = canvas.getContext('2d');
    const timelineContainer = document.getElementById('ganttTimeline');
    const filteredWorks = getFilteredWorks();
    
    const rowHeight = 50;
    const titleWidth = 150;
    const dayWidth = 30;
    const barHeight = 30;
    
    const dateRange = getDateRange(works);
    const totalDays = dateRange.days;
    const timelineWidth = totalDays * dayWidth;
    
    canvas.width = titleWidth + timelineWidth;
    canvas.height = Math.max(filteredWorks.length * rowHeight, 100);
    
    timelineContainer.innerHTML = '';
    timelineContainer.style.minWidth = timelineWidth + 'px';
    
    let currentDate = new Date(dateRange.start);
    let lastMonth = -1;
    
    for (let i = 0; i < totalDays; i++) {
        const dateEl = document.createElement('div');
        dateEl.className = 'timeline-date';
        
        if (currentDate.getDate() === 1 || lastMonth !== currentDate.getMonth()) {
            dateEl.innerHTML = `<strong>${currentDate.getMonth() + 1}月</strong>`;
            lastMonth = currentDate.getMonth();
        } else if (currentDate.getDate() % 5 === 0 || i === totalDays - 1) {
            dateEl.textContent = currentDate.getDate();
        }
        
        timelineContainer.appendChild(dateEl);
        currentDate.setDate(currentDate.getDate() + 1);
    }
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    filteredWorks.forEach((work, rowIndex) => {
        const y = rowIndex * rowHeight;
        const barY = y + (rowHeight - barHeight) / 2;
        
        ctx.fillStyle = '#faf6f2';
        ctx.fillRect(0, y, canvas.width, rowHeight);
        
        if (rowIndex < filteredWorks.length - 1) {
            ctx.strokeStyle = '#e8ddd0';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(0, y + rowHeight);
            ctx.lineTo(canvas.width, y + rowHeight);
            ctx.stroke();
        }
        
        ctx.fillStyle = '#5d4e37';
        ctx.font = '13px PingFang SC, Microsoft YaHei, sans-serif';
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        
        const displayName = work.name.length > 10 ? work.name.substring(0, 10) + '...' : work.name;
        ctx.fillText(displayName, 15, y + rowHeight / 2);
        
        ctx.strokeStyle = '#e0d4c8';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(titleWidth, y);
        ctx.lineTo(titleWidth, y + rowHeight);
        ctx.stroke();
        
        const workStart = new Date(work.startDate);
        const workEnd = new Date(work.endDate);
        const totalDuration = workEnd - workStart;
        
        const startOffset = (workStart - dateRange.start) / (1000 * 60 * 60 * 24);
        const startX = titleWidth + startOffset * dayWidth;
        
        const workDays = Math.ceil((workEnd - workStart) / (1000 * 60 * 60 * 24));
        const barWidth = workDays * dayWidth;
        
        const gradient = ctx.createLinearGradient(startX, 0, startX + barWidth, 0);
        
        if (work.status === '已完成' || work.currentStage >= STAGES.length) {
            gradient.addColorStop(0, STAGE_COLORS['已完成']);
            gradient.addColorStop(1, STAGE_COLORS['已完成']);
        } else if (work.currentStage === 0) {
            gradient.addColorStop(0, STAGE_COLORS['未开始']);
            gradient.addColorStop(1, STAGE_COLORS['未开始']);
        } else {
            const currentStageProgress = work.currentStage / STAGES.length;
            
            for (let i = 0; i < work.currentStage; i++) {
                const stageStart = i / STAGES.length;
                const stageEnd = (i + 1) / STAGES.length;
                gradient.addColorStop(stageStart, STAGE_COLORS[STAGES[i]]);
                gradient.addColorStop(Math.min(stageEnd, currentStageProgress), STAGE_COLORS[STAGES[i]]);
            }
            
            const remainingStart = currentStageProgress;
            gradient.addColorStop(remainingStart, STAGE_COLORS['未开始']);
            gradient.addColorStop(1, STAGE_COLORS['未开始']);
        }
        
        ctx.fillStyle = gradient;
        roundRect(ctx, startX, barY, barWidth, barHeight, 6);
        ctx.fill();
        
        ctx.fillStyle = 'white';
        ctx.font = '12px PingFang SC, Microsoft YaHei, sans-serif';
        ctx.textAlign = 'center';
        
        let stageText;
        if (work.status === '已完成' || work.currentStage >= STAGES.length) {
            stageText = '✓ 已完成';
        } else if (work.currentStage === 0) {
            stageText = '未开始';
        } else {
            stageText = STAGES[work.currentStage - 1];
        }
        
        ctx.fillText(stageText, startX + barWidth / 2, y + rowHeight / 2);
        
        if (work.status === '暂停') {
            ctx.strokeStyle = '#f39c12';
            ctx.lineWidth = 3;
            ctx.setLineDash([5, 3]);
            roundRect(ctx, startX - 2, barY - 2, barWidth + 4, barHeight + 4, 8);
            ctx.stroke();
            ctx.setLineDash([]);
        }
    });
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (today >= dateRange.start && today <= dateRange.end) {
        const todayOffset = (today - dateRange.start) / (1000 * 60 * 60 * 24);
        const todayX = titleWidth + todayOffset * dayWidth;
        
        ctx.strokeStyle = '#e74c3c';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.beginPath();
        ctx.moveTo(todayX, 0);
        ctx.lineTo(todayX, canvas.height);
        ctx.stroke();
        ctx.setLineDash([]);
        
        ctx.fillStyle = '#e74c3c';
        ctx.beginPath();
        ctx.moveTo(todayX, 0);
        ctx.lineTo(todayX - 6, 12);
        ctx.lineTo(todayX + 6, 12);
        ctx.closePath();
        ctx.fill();
        
        ctx.fillStyle = 'white';
        ctx.font = '10px PingFang SC, Microsoft YaHei, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('今', todayX, 8);
    }
}

function roundRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
}

document.addEventListener('DOMContentLoaded', init);
