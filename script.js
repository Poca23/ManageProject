class ManageProject {
    constructor() {
        this.tasks = JSON.parse(localStorage.getItem('manageproject-tasks')) || [];
        this.init();
    }

    init() {
        this.bindEvents();
        this.render();
        this.checkDeadlines();
        setInterval(() => this.checkDeadlines(), 60000);
    }

    bindEvents() {
        document.getElementById('addTaskBtn').onclick = () => this.openModal();
        document.querySelector('.close').onclick = () => this.closeModal();
        document.getElementById('taskForm').onsubmit = (e) => this.saveTask(e);
        
        window.onclick = (e) => {
            if (e.target === document.getElementById('modal')) this.closeModal();
            if (e.target === document.getElementById('detailModal')) this.closeDetailModal();
        };
    }

    openModal(task = null) {
        const modal = document.getElementById('modal');
        const form = document.getElementById('taskForm');
        
        if (task) {
            document.getElementById('modalTitle').textContent = 'Modifier la tâche';
            document.getElementById('taskId').value = task.id;
            document.getElementById('taskName').value = task.name;
            document.getElementById('taskDesc').value = task.description;
            document.getElementById('taskAssignee').value = task.assignee;
            document.getElementById('taskManager').value = task.manager || '';
            document.getElementById('taskDeadline').value = task.deadline;
            document.getElementById('taskPriority').value = task.priority;
        } else {
            document.getElementById('modalTitle').textContent = 'Nouvelle tâche';
            form.reset();
            document.getElementById('taskId').value = '';
        }
        
        modal.style.display = 'block';
    }

    closeModal() {
        document.getElementById('modal').style.display = 'none';
    }

    openDetailModal(taskId) {
        const task = this.tasks.find(t => t.id === taskId);
        if (!task) return;

        const priorityEmoji = { high: '🔴', medium: '🟡', low: '🟢' };
        const statusEmoji = { todo: '📝', progress: '⚡', done: '✅' };
        
        document.getElementById('taskDetails').innerHTML = `
            <div class="task-detail">
                <h3>${task.name}</h3>
                
                <div class="task-detail-section">
                    <span class="task-detail-label">Description :</span>
                    ${task.description || 'Aucune description'}
                </div>
                
                <div class="task-detail-section">
                    <span class="task-detail-label">👤 Assigné à :</span>
                    ${task.assignee}
                </div>
                
                <div class="task-detail-section">
                    <span class="task-detail-label">👔 Chef de projet :</span>
                    ${task.manager || 'Non assigné'}
                </div>
                
                <div class="task-detail-section">
                    <span class="task-detail-label">📅 Échéance :</span>
                    ${new Date(task.deadline).toLocaleDateString('fr-FR')}
                </div>
                
                <div class="task-detail-section">
                    <span class="task-detail-label">Priorité :</span>
                    ${priorityEmoji[task.priority]} ${task.priority.toUpperCase()}
                </div>
                
                <div class="task-detail-section">
                    <span class="task-detail-label">Statut :</span>
                    ${statusEmoji[task.status]} ${task.status === 'todo' ? 'À faire' : task.status === 'progress' ? 'En cours' : 'Terminé'}
                </div>
                
                <button onclick="app.openModal(${JSON.stringify(task).replace(/"/g, '&quot;')}); app.closeDetailModal()" class="btn btn-primary">Modifier</button>
            </div>
        `;
        
        document.getElementById('detailModal').style.display = 'block';
    }

    closeDetailModal() {
        document.getElementById('detailModal').style.display = 'none';
    }

    truncateDescription(description, wordCount = 3) {
        if (!description) return '';
        const words = description.split(' ');
        return words.length <= wordCount ? description : words.slice(0, wordCount).join(' ') + '...';
    }

    saveTask(e) {
        e.preventDefault();
        
        const taskId = document.getElementById('taskId').value;
        
        const task = {
            id: taskId || Date.now().toString(),
            name: document.getElementById('taskName').value,
            description: document.getElementById('taskDesc').value,
            assignee: document.getElementById('taskAssignee').value,
            manager: document.getElementById('taskManager').value,
            deadline: document.getElementById('taskDeadline').value,
            priority: document.getElementById('taskPriority').value,
            status: taskId ? this.tasks.find(t => t.id === taskId)?.status || 'todo' : 'todo',
            createdAt: taskId ? this.tasks.find(t => t.id === taskId)?.createdAt || new Date().toISOString() : new Date().toISOString()
        };

        if (taskId) {
            const index = this.tasks.findIndex(t => t.id === taskId);
            this.tasks[index] = task;
        } else {
            this.tasks.push(task);
        }

        this.saveToStorage();
        this.render();
        this.closeModal();
        this.showNotification('Tâche sauvegardée avec succès!');
    }

    moveTask(taskId, newStatus) {
        const task = this.tasks.find(t => t.id === taskId);
        if (task) {
            task.status = newStatus;
            this.saveToStorage();
            this.render();
            
            if (newStatus === 'done') {
                this.showNotification(`✅ Tâche "${task.name}" terminée par ${task.assignee} (Chef: ${task.manager})`);
            }
        }
    }

    deleteTask(taskId) {
        this.tasks = this.tasks.filter(t => t.id !== taskId);
        this.saveToStorage();
        this.render();
        this.showNotification('Tâche supprimée');
    }

    render() {
        const columns = {
            todo: document.getElementById('todo'),
            progress: document.getElementById('progress'),
            done: document.getElementById('done')
        };

        Object.values(columns).forEach(col => col.innerHTML = '');

        this.tasks.forEach(task => {
            const taskEl = this.createTaskElement(task);
            columns[task.status].appendChild(taskEl);
        });

        this.updateStats();
    }

    createTaskElement(task) {
        const div = document.createElement('div');
        div.className = `task-card ${task.priority}`;
        div.onclick = (e) => {
            if (e.target.tagName !== 'BUTTON') {
                this.openDetailModal(task.id);
            }
        };
        
        const isUrgent = this.isTaskUrgent(task);
        if (isUrgent) div.classList.add('urgent');

        const priorityEmoji = { high: '🔴', medium: '🟡', low: '🟢' };
        const statusActions = this.getStatusActions(task.status, task.id);
        const shortDesc = this.truncateDescription(task.description);

        div.innerHTML = `
            <div class="task-header">
                <span class="task-title" onclick="app.openDetailModal('${task.id}')">${task.name}</span>
                <div class="task-actions">
                    ${statusActions}
                    <button onclick="app.openModal(${JSON.stringify(task).replace(/"/g, '&quot;')})" title="Modifier">✏️</button>
                    <button onclick="app.deleteTask('${task.id}')" title="Supprimer">🗑️</button>
                </div>
            </div>
            ${shortDesc ? `<div class="task-desc-short">${shortDesc}</div>` : ''}
            <div class="task-people">
                <div class="task-assignee">👤 ${task.assignee}</div>
                <div class="task-manager">👔 Chef: ${task.manager || 'Non assigné'}</div>
            </div>
            <div class="task-meta">
                ${priorityEmoji[task.priority]} ${new Date(task.deadline).toLocaleDateString('fr-FR')}
                ${isUrgent ? ' • ⚠️ URGENT' : ''}
            </div>
        `;

        return div;
    }

    getStatusActions(status, taskId) {
        const actions = [];
        
        if (status !== 'todo') actions.push(`<button onclick="app.moveTask('${taskId}', 'todo')" title="À faire">📝</button>`);
        if (status !== 'progress') actions.push(`<button onclick="app.moveTask('${taskId}', 'progress')" title="En cours">⚡</button>`);
        if (status !== 'done') actions.push(`<button onclick="app.moveTask('${taskId}', 'done')" title="Terminé">✅</button>`);
        
        return actions.join('');
    }

    isTaskUrgent(task) {
        const today = new Date();
        const deadline = new Date(task.deadline);
        const diffDays = Math.ceil((deadline - today) / (1000 * 60 * 60 * 24));
        return diffDays <= 2 && task.status !== 'done';
    }

    checkDeadlines() {
        this.tasks.forEach(task => {
            if (this.isTaskUrgent(task) && task.status !== 'done') {
                const deadline = new Date(task.deadline);
                const diffDays = Math.ceil((deadline - Date.now()) / (1000 * 60 * 60 * 24));
                
                if (diffDays <= 1) {
                    this.showNotification(`⚠️ Tâche "${task.name}" assignée à ${task.assignee} expire dans ${diffDays} jour(s)! (Chef: ${task.manager})`, 'warning');
                }
            }
        });
    }

    updateStats() {
        document.getElementById('totalTasks').textContent = this.tasks.length;
        document.getElementById('inProgress').textContent = this.tasks.filter(t => t.status === 'progress').length;
        document.getElementById('completed').textContent = this.tasks.filter(t => t.status === 'done').length;
    }

    showNotification(message, type = 'success') {
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.textContent = message;
        
        document.getElementById('notifications').appendChild(notification);
        
        setTimeout(() => notification.remove(), 3000);
    }

    saveToStorage() {
        localStorage.setItem('manageproject-tasks', JSON.stringify(this.tasks));
    }
}

const app = new ManageProject();
