class EventManager {
    constructor() {
        this.events = this.loadEvents();
        this.editingId = null;
        this.init();
    }

    init() {
        this.bindEvents();
        this.render();
    }

    loadEvents() {
        const stored = localStorage.getItem('interviewEvents');
        return stored ? JSON.parse(stored) : [];
    }

    saveEvents() {
        localStorage.setItem('interviewEvents', JSON.stringify(this.events));
    }

    generateId() {
        return Date.now().toString(36) + Math.random().toString(36).substr(2);
    }

    addEvent(event) {
        const newEvent = {
            id: this.generateId(),
            ...event,
            createdAt: new Date().toISOString()
        };
        this.events.push(newEvent);
        this.saveEvents();
        this.render();
    }

    updateEvent(id, updatedEvent) {
        const index = this.events.findIndex(e => e.id === id);
        if (index !== -1) {
            this.events[index] = {
                ...this.events[index],
                ...updatedEvent
            };
            this.saveEvents();
            this.render();
        }
    }

    deleteEvent(id) {
        if (confirm('确定要删除这条记录吗？')) {
            this.events = this.events.filter(e => e.id !== id);
            this.saveEvents();
            this.render();
        }
    }

    getEventStatus(eventDate) {
        const now = new Date();
        const eventDateTime = new Date(eventDate);
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);

        if (eventDateTime < now) {
            return 'past';
        } else if (eventDateTime >= todayStart && eventDateTime < todayEnd) {
            return 'today';
        } else {
            return 'upcoming';
        }
    }

    formatDate(dateStr) {
        const date = new Date(dateStr);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return `${year}年${month}月${day}日 ${hours}:${minutes}`;
    }

    getStatusText(status) {
        const statusMap = {
            upcoming: '即将到来',
            today: '今天',
            past: '已过去'
        };
        return statusMap[status] || status;
    }

    getTypeIcon(type) {
        const iconMap = {
            '笔试': '📝',
            '面试': '💬',
            '群面': '👥',
            '终面': '🎯',
            'Offer': '🎉',
            '其他': '📋'
        };
        return iconMap[type] || '📋';
    }

    filterEvents() {
        const statusFilter = document.getElementById('statusFilter').value;
        const typeFilter = document.getElementById('typeFilter').value;

        return this.events.filter(event => {
            const status = this.getEventStatus(event.eventDate);
            const statusMatch = statusFilter === 'all' || status === statusFilter;
            const typeMatch = typeFilter === 'all' || event.eventType === typeFilter;
            return statusMatch && typeMatch;
        });
    }

    sortEvents(events) {
        return [...events].sort((a, b) => {
            return new Date(a.eventDate) - new Date(b.eventDate);
        });
    }

    updateStats() {
        const total = this.events.length;
        let upcoming = 0;
        let today = 0;
        let past = 0;

        this.events.forEach(event => {
            const status = this.getEventStatus(event.eventDate);
            if (status === 'upcoming') upcoming++;
            else if (status === 'today') today++;
            else past++;
        });

        document.getElementById('totalCount').textContent = total;
        document.getElementById('upcomingCount').textContent = upcoming + today;
        document.getElementById('pastCount').textContent = past;
    }

    createEventCard(event) {
        const status = this.getEventStatus(event.eventDate);
        const card = document.createElement('div');
        card.className = `event-card ${status}`;
        card.dataset.id = event.id;

        card.innerHTML = `
            <div class="event-header">
                <div class="event-company">${this.escapeHtml(event.companyName)}</div>
                <span class="event-type ${event.eventType}">${this.getTypeIcon(event.eventType)} ${event.eventType}</span>
            </div>
            <span class="event-status ${status}">${this.getStatusText(status)}</span>
            <div class="event-datetime">
                <span class="icon">📅</span>
                <span>${this.formatDate(event.eventDate)}</span>
            </div>
            ${event.eventNote ? `<div class="event-note">${this.escapeHtml(event.eventNote)}</div>` : ''}
            <div class="event-actions">
                <button class="edit-btn" data-id="${event.id}">✏️ 编辑</button>
                <button class="delete-btn" data-id="${event.id}">🗑️ 删除</button>
            </div>
        `;

        return card;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    render() {
        const eventsList = document.getElementById('eventsList');
        const emptyState = document.getElementById('emptyState');
        
        const filteredEvents = this.filterEvents();
        const sortedEvents = this.sortEvents(filteredEvents);

        this.updateStats();

        const existingCards = eventsList.querySelectorAll('.event-card');
        existingCards.forEach(card => card.remove());

        if (sortedEvents.length === 0) {
            emptyState.style.display = 'block';
        } else {
            emptyState.style.display = 'none';
            sortedEvents.forEach(event => {
                const card = this.createEventCard(event);
                eventsList.appendChild(card);
            });
        }
    }

    openModal(event = null) {
        const modal = document.getElementById('modal');
        const form = document.getElementById('eventForm');
        const modalTitle = modal.querySelector('h2');

        form.reset();
        this.editingId = null;

        if (event) {
            modalTitle.textContent = '编辑记录';
            this.editingId = event.id;
            document.getElementById('companyName').value = event.companyName;
            document.getElementById('eventType').value = event.eventType;
            document.getElementById('eventDate').value = this.formatDateTimeLocal(event.eventDate);
            document.getElementById('eventNote').value = event.eventNote || '';
        } else {
            modalTitle.textContent = '添加记录';
        }

        modal.classList.add('active');
    }

    closeModal() {
        const modal = document.getElementById('modal');
        modal.classList.remove('active');
        this.editingId = null;
    }

    formatDateTimeLocal(dateStr) {
        const date = new Date(dateStr);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return `${year}-${month}-${day}T${hours}:${minutes}`;
    }

    handleFormSubmit(e) {
        e.preventDefault();

        const eventData = {
            companyName: document.getElementById('companyName').value.trim(),
            eventType: document.getElementById('eventType').value,
            eventDate: document.getElementById('eventDate').value,
            eventNote: document.getElementById('eventNote').value.trim()
        };

        if (!eventData.companyName || !eventData.eventType || !eventData.eventDate) {
            alert('请填写完整信息');
            return;
        }

        if (this.editingId) {
            this.updateEvent(this.editingId, eventData);
        } else {
            this.addEvent(eventData);
        }

        this.closeModal();
    }

    bindEvents() {
        const addBtn = document.getElementById('addBtn');
        const cancelBtn = document.getElementById('cancelBtn');
        const eventForm = document.getElementById('eventForm');
        const modal = document.getElementById('modal');
        const statusFilter = document.getElementById('statusFilter');
        const typeFilter = document.getElementById('typeFilter');
        const eventsList = document.getElementById('eventsList');

        addBtn.addEventListener('click', () => this.openModal());

        cancelBtn.addEventListener('click', () => this.closeModal());

        eventForm.addEventListener('submit', (e) => this.handleFormSubmit(e));

        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                this.closeModal();
            }
        });

        statusFilter.addEventListener('change', () => this.render());
        typeFilter.addEventListener('change', () => this.render());

        eventsList.addEventListener('click', (e) => {
            const editBtn = e.target.closest('.edit-btn');
            const deleteBtn = e.target.closest('.delete-btn');

            if (editBtn) {
                const id = editBtn.dataset.id;
                const event = this.events.find(e => e.id === id);
                if (event) {
                    this.openModal(event);
                }
            }

            if (deleteBtn) {
                const id = deleteBtn.dataset.id;
                this.deleteEvent(id);
            }
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                this.closeModal();
            }
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    new EventManager();
});
