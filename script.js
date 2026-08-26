class Timer {
    constructor(duration, onTick, onComplete) {
        this.initialDuration = duration * 60;
        this.remaining = this.initialDuration;
        this.isRunning = false;
        this.interval = null;
        this.onTick = onTick;
        this.onComplete = onComplete;
    }

    start() {
        if (this.isRunning) return;
        this.isRunning = true;
        this.interval = setInterval(() => {
            this.remaining--;
            this.onTick(this.remaining, this.initialDuration);
            if (this.remaining <= 0) {
                this.complete();
            }
        }, 1000);
    }

    pause() {
        if (!this.isRunning) return;
        this.isRunning = false;
        clearInterval(this.interval);
    }

    reset(newDuration) {
        this.pause();
        if (newDuration) {
            this.initialDuration = newDuration * 60;
        }
        this.remaining = this.initialDuration;
        this.onTick(this.remaining, this.initialDuration);
    }

    complete() {
        this.pause();
        this.onComplete();
    }
}

class App {
    constructor() {
        // DOM Elements
        this.timeDisplay = document.getElementById('time-display');
        this.progressRing = document.getElementById('progress-ring');
        this.btnToggle = document.getElementById('btn-toggle');
        this.btnReset = document.getElementById('btn-reset');
        this.btnSettings = document.getElementById('btn-settings');
        this.modeIndicator = document.getElementById('mode-indicator');
        this.pomodoroCounter = document.getElementById('pomodoro-counter');
        this.body = document.body;

        // Todo Elements
        this.todoInput = document.getElementById('todo-input');
        this.btnAddTodo = document.getElementById('btn-add-todo');
        this.todoList = document.getElementById('todo-list');

        // Modal Elements
        this.modal = document.getElementById('settings-modal');
        this.inputStudy = document.getElementById('study-time');
        this.inputBreak = document.getElementById('break-time');
        this.btnSave = document.getElementById('btn-save');
        this.btnCancel = document.getElementById('btn-cancel');

        // Volume Elements
        this.volInputZen = document.getElementById('vol-zen');
        this.volInputLofi = document.getElementById('vol-lofi');
        this.volInputGong = document.getElementById('vol-gong');

        // Music Controls
        this.btnSkip = document.getElementById('btn-skip');

        // Audio Elements
        this.audioZen = document.getElementById('audio-zen');
        this.audioLofi = document.getElementById('audio-lofi');
        this.audioGong = document.getElementById('audio-gong');

        // State
        this.isStudyMode = true;
        this.studyTime = 25;
        this.breakTime = 5;
        this.completedSessions = 0;

        // Default Volumes
        this.volumes = {
            zen: 0.5,
            lofi: 0.5,
            gong: 0.5
        };

        this.loadSettings();

        // Progress Ring Circumference
        this.circumference = 2 * Math.PI * 140;
        this.progressRing.style.strokeDasharray = `${this.circumference} ${this.circumference}`;

        // Audio Tracks Config
        this.audioConfig = {
            zen: [
                "https://cdn.pixabay.com/audio/2026/02/23/audio_bdf36d1883.mp3",
                "https://cdn.pixabay.com/audio/2026/02/25/audio_46cc0bb095.mp3",
                "https://cdn.pixabay.com/audio/2026/02/23/audio_989ba0e582.mp3",
                "https://cdn.pixabay.com/audio/2023/12/06/audio_645509786a.mp3",
                "https://cdn.pixabay.com/audio/2026/03/07/audio_36b7c78f03.mp3"
            ],
            lofi: [
                "https://cdn.pixabay.com/audio/2023/07/30/audio_e0908e8569.mp3",
                "https://cdn.pixabay.com/audio/2026/03/06/audio_6a35f8f476.mp3",
                "https://cdn.pixabay.com/audio/2026/03/07/audio_beb873321e.mp3",
                "https://cdn.pixabay.com/audio/2025/05/19/audio_16df82c119.mp3"
            ],
            gong: "https://cdn.pixabay.com/audio/2024/01/19/audio_604af40b47.mp3"
        };
        this.currentZenTrackIndex = 0;
        this.currentLofiTrackIndex = 0;

        // Shuffle Playlists for variety
        this.shufflePlaylists();

        // Apply Initial Sources
        this.audioZen.src = this.audioConfig.zen[this.currentZenTrackIndex];
        this.audioLofi.src = this.audioConfig.lofi[this.currentLofiTrackIndex];
        this.audioGong.src = this.audioConfig.gong;

        // Initialize Timer
        this.timer = new Timer(
            this.studyTime,
            this.updateDisplay.bind(this),
            this.switchMode.bind(this)
        );

        this.initEventListeners();
        this.updateDisplay(this.studyTime * 60, this.studyTime * 60);
        this.loadTodos();
    }

    initEventListeners() {
        this.btnToggle.addEventListener('click', () => this.toggleTimer());
        this.btnReset.addEventListener('click', () => this.resetTimer());

        // Settings Modal
        this.btnSettings.addEventListener('click', () => {
            this.captureInitialSettings();
            this.modal.classList.remove('hidden');
        });
        this.btnCancel.addEventListener('click', () => this.cancelSettings());
        this.btnSave.addEventListener('click', () => this.saveSettings());

        // Todo List
        this.btnAddTodo.addEventListener('click', () => this.addTodo());
        this.todoInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addTodo();
        });

        // Skip Track
        this.btnSkip.addEventListener('click', () => this.skipTrack());
        this.audioZen.addEventListener('ended', () => this.skipTrack());
        this.audioLofi.addEventListener('ended', () => this.skipTrack());

        // Volume Listeners
        this.volInputZen.addEventListener('input', (e) => this.setVolume('zen', e.target.value));
        this.volInputLofi.addEventListener('input', (e) => this.setVolume('lofi', e.target.value));
        this.volInputGong.addEventListener('input', (e) => this.setVolume('gong', e.target.value));

        // Drag and Drop reordering
        this.todoList.addEventListener('dragover', (e) => this.handleDragOver(e));
    }

    toggleTimer() {
        if (this.timer.isRunning) {
            this.timer.pause();
            this.btnToggle.innerHTML = '<span class="icon">▶</span> Iniciar';
            this.pauseAudio();
        } else {
            this.timer.start();
            this.btnToggle.innerHTML = '<span class="icon">⏸</span> Pausar';
            this.playAudio();
        }
    }

    resetTimer() {
        this.timer.reset();
        this.btnToggle.innerHTML = '<span class="icon">▶</span> Iniciar';
        this.pauseAudio();
        this.resetAudio();
    }

    updateDisplay(remaining, total) {
        const minutes = Math.floor(remaining / 60);
        const seconds = remaining % 60;
        this.timeDisplay.textContent = `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

        // Update Progress Ring
        const offset = this.circumference - (remaining / total) * this.circumference;
        this.progressRing.style.strokeDashoffset = offset;
    }

    switchMode() {
        // If finishing study mode, increment counter
        if (this.isStudyMode) {
            this.completedSessions++;
            this.pomodoroCounter.textContent = `Sesiones: ${this.completedSessions}`;
        }

        this.isStudyMode = !this.isStudyMode;

        // Play Gong for transition
        // Resetting currentTime ensures it plays from start even if previously played
        this.audioGong.currentTime = 0;
        this.audioGong.play().catch(e => console.log("Gong play failed:", e));

        if (this.isStudyMode) {
            this.modeIndicator.textContent = "Modo Estudio";
            this.body.classList.remove('mode-break');
            this.timer.reset(this.studyTime);
        } else {
            this.modeIndicator.textContent = "Modo Descanso";
            this.body.classList.add('mode-break');
            this.timer.reset(this.breakTime);
        }

        // Auto-start next phase with a slight delay for the music to let the gong shine
        this.timer.start();
        setTimeout(() => {
            this.playAudio();
        }, 2000); // 2 second delay for background music
    }

    playAudio() {
        // Ensure we don't play if paused manually during the delay
        if (!this.timer.isRunning) return;

        if (this.isStudyMode) {
            this.audioLofi.pause();
            this.audioZen.play().catch(e => console.log("Audio play failed:", e));
        } else {
            this.audioZen.pause();
            this.audioLofi.play().catch(e => console.log("Audio play failed:", e));
        }
    }

    skipTrack() {
        if (this.isStudyMode) {
            this.currentZenTrackIndex = (this.currentZenTrackIndex + 1) % this.audioConfig.zen.length;
            this.audioZen.src = this.audioConfig.zen[this.currentZenTrackIndex];
            this.audioZen.load();
            if (this.timer.isRunning) this.audioZen.play().catch(e => console.log("Audio play failed:", e));
        } else {
            this.currentLofiTrackIndex = (this.currentLofiTrackIndex + 1) % this.audioConfig.lofi.length;
            this.audioLofi.src = this.audioConfig.lofi[this.currentLofiTrackIndex];
            this.audioLofi.load();
            if (this.timer.isRunning) this.audioLofi.play().catch(e => console.log("Audio play failed:", e));
        }
    }

    shufflePlaylists() {
        this.shuffleArray(this.audioConfig.zen);
        this.shuffleArray(this.audioConfig.lofi);
    }

    shuffleArray(array) {
        for (let i = array.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [array[i], array[j]] = [array[j], array[i]];
        }
    }

    pauseAudio() {
        this.audioZen.pause();
        this.audioLofi.pause();
    }

    resetAudio() {
        this.audioZen.currentTime = 0;
        this.audioLofi.currentTime = 0;
    }

    setVolume(type, value) {
        const volume = parseFloat(value);
        this.volumes[type] = volume;
        if (type === 'zen') this.audioZen.volume = volume;
        if (type === 'lofi') this.audioLofi.volume = volume;
        if (type === 'gong') this.audioGong.volume = volume;
    }

    saveSettings() {
        const newStudy = parseInt(this.inputStudy.value);
        const newBreak = parseInt(this.inputBreak.value);

        if (newStudy > 0 && newBreak > 0) {
            const studyTimeChanged = this.studyTime !== newStudy;
            const breakTimeChanged = this.breakTime !== newBreak;

            this.studyTime = newStudy;
            this.breakTime = newBreak;
            
            // Volume values are already updated in real-time by 'input' event,
            this.volumes.zen = parseFloat(this.volInputZen.value);
            this.volumes.lofi = parseFloat(this.volInputLofi.value);
            this.volumes.gong = parseFloat(this.volInputGong.value);

            const settings = {
                studyTime: this.studyTime,
                breakTime: this.breakTime,
                volumes: this.volumes
            };
            localStorage.setItem('zenfocus_settings', JSON.stringify(settings));

            // Only reset timer if currently active mode duration changed
            if (this.isStudyMode && studyTimeChanged) {
                this.timer.reset(this.studyTime);
                this.btnToggle.innerHTML = '<span class="icon">▶</span> Iniciar';
            } else if (!this.isStudyMode && breakTimeChanged) {
                this.timer.reset(this.breakTime);
                this.btnToggle.innerHTML = '<span class="icon">▶</span> Iniciar';
            }

            this.modal.classList.add('hidden');
        }
    }

    captureInitialSettings() {
        this.initialSettings = {
            studyTime: this.studyTime,
            breakTime: this.breakTime,
            volumes: { ...this.volumes }
        };
    }

    cancelSettings() {
        if (this.initialSettings) {
            // Revert volumes
            this.volumes = { ...this.initialSettings.volumes };
            
            // Sync UI inputs
            this.inputStudy.value = this.initialSettings.studyTime;
            this.inputBreak.value = this.initialSettings.breakTime;
            this.volInputZen.value = this.volumes.zen;
            this.volInputLofi.value = this.volumes.lofi;
            this.volInputGong.value = this.volumes.gong;

            // Apply volumes to audio elements
            this.audioZen.volume = this.volumes.zen;
            this.audioLofi.volume = this.volumes.lofi;
            this.audioGong.volume = this.volumes.gong;
        }
        this.modal.classList.add('hidden');
    }

    loadSettings() {
        const saved = localStorage.getItem('zenfocus_settings');
        if (saved) {
            const settings = JSON.parse(saved);
            this.studyTime = settings.studyTime || 25;
            this.breakTime = settings.breakTime || 5;
            if (settings.volumes) {
                this.volumes = settings.volumes;
            }

            // Sync inputs
            this.inputStudy.value = this.studyTime;
            this.inputBreak.value = this.breakTime;
            this.volInputZen.value = this.volumes.zen;
            this.volInputLofi.value = this.volumes.lofi;
            this.volInputGong.value = this.volumes.gong;

            // Apply volumes to audio elements
            this.audioZen.volume = this.volumes.zen;
            this.audioLofi.volume = this.volumes.lofi;
            this.audioGong.volume = this.volumes.gong;
        }
    }

    // Todo List Methods
    addTodo() {
        const text = this.todoInput.value.trim();
        if (text) {
            this.createTodoElement(text);
            this.todoInput.value = '';
            this.saveTodos();
        }
    }

    createTodoElement(text, completed = false, subtasks = []) {
        const li = document.createElement('li');
        li.className = `todo-item ${completed ? 'completed' : ''}`;
        li.draggable = true;

        // Parent Todo Content Row
        const todoContent = document.createElement('div');
        todoContent.className = 'todo-content';

        // Drag Events (limited to the whole todo-item)
        li.addEventListener('dragstart', () => {
            li.classList.add('dragging');
        });
        li.addEventListener('dragend', () => {
            li.classList.remove('dragging');
            this.saveTodos();
        });

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'todo-checkbox';
        checkbox.checked = completed;
        checkbox.addEventListener('change', () => {
            li.classList.toggle('completed');
            this.saveTodos();
        });

        const span = document.createElement('span');
        span.textContent = text;
        this.addEditListener(span, li, todoContent);

        const btnActions = document.createElement('div');
        btnActions.className = 'btn-actions';

        const addSubtaskBtn = document.createElement('button');
        addSubtaskBtn.className = 'btn-add-subtask';
        addSubtaskBtn.innerHTML = '+ Sub';
        addSubtaskBtn.title = 'Añadir sub-tarea';
        addSubtaskBtn.addEventListener('click', () => {
            this.createSubtaskElement(subtaskList, "Nueva sub-tarea");
            this.saveTodos();
        });

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'btn-delete';
        deleteBtn.innerHTML = '✕';
        deleteBtn.addEventListener('click', () => {
            li.remove();
            this.saveTodos();
        });

        btnActions.appendChild(addSubtaskBtn);
        btnActions.appendChild(deleteBtn);

        todoContent.appendChild(checkbox);
        todoContent.appendChild(span);
        todoContent.appendChild(btnActions);
        li.appendChild(todoContent);

        // Subtask List Container
        const subtaskList = document.createElement('ul');
        subtaskList.className = 'subtask-list';
        li.appendChild(subtaskList);

        // Add existing subtasks
        subtasks.forEach(sub => {
            this.createSubtaskElement(subtaskList, sub.text, sub.completed);
        });

        this.todoList.appendChild(li);
    }

    createSubtaskElement(container, text, completed = false) {
        const li = document.createElement('li');
        li.className = `subtask-item ${completed ? 'completed' : ''}`;
        li.draggable = true;

        // Drag Events
        li.addEventListener('dragstart', (e) => {
            e.stopPropagation(); // Avoid triggering parent's dragstart
            li.classList.add('dragging');
        });

        li.addEventListener('dragend', () => {
            li.classList.remove('dragging');
            this.saveTodos();
        });

        const checkbox = document.createElement('input');
        checkbox.type = 'checkbox';
        checkbox.className = 'todo-checkbox';
        checkbox.checked = completed;
        checkbox.addEventListener('change', () => {
            li.classList.toggle('completed');
            this.saveTodos();
        });

        const span = document.createElement('span');
        span.textContent = text;
        this.addEditListener(span, li, li);

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'btn-delete';
        deleteBtn.innerHTML = '✕';
        deleteBtn.addEventListener('click', () => {
            li.remove();
            this.saveTodos();
        });

        li.appendChild(checkbox);
        li.appendChild(span);
        li.appendChild(deleteBtn);
        container.appendChild(li);
    }

    addEditListener(span, itemLi, parentContainer) {
        span.addEventListener('click', () => {
            if (itemLi.classList.contains('completed')) return;

            const currentText = span.textContent;
            const input = document.createElement('input');
            input.type = 'text';
            input.className = 'todo-edit-input';
            input.value = currentText;

            parentContainer.replaceChild(input, span);
            input.focus();

            const saveEdit = () => {
                const newText = input.value.trim();
                const wasChanged = newText && newText !== currentText;
                
                if (wasChanged) {
                    span.textContent = newText;
                }
                
                if (input.parentNode === parentContainer) {
                    parentContainer.replaceChild(span, input);
                }

                if (wasChanged) {
                    this.saveTodos();
                }
            };

            input.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') saveEdit();
                if (e.key === 'Escape') {
                    if (input.parentNode === parentContainer) {
                        parentContainer.replaceChild(span, input);
                    }
                }
            });

            input.addEventListener('blur', saveEdit);
        });
    }

    saveTodos() {
        const todos = [];
        this.todoList.querySelectorAll('.todo-item').forEach(item => {
            const contentRow = item.querySelector('.todo-content');
            if (!contentRow) return;

            const span = contentRow.querySelector('span');
            const input = contentRow.querySelector('.todo-edit-input');
            const text = span ? span.textContent : (input ? input.value : '');
            
            const subtasks = [];
            item.querySelectorAll('.subtask-list .subtask-item').forEach(sub => {
                const subSpan = sub.querySelector('span');
                const subInput = sub.querySelector('.todo-edit-input');
                const subText = subSpan ? subSpan.textContent : (subInput ? subInput.value : '');
                subtasks.push({
                    text: subText,
                    completed: sub.querySelector('.todo-checkbox').checked
                });
            });

            todos.push({
                text: text,
                completed: contentRow.querySelector('.todo-checkbox').checked,
                subtasks: subtasks
            });
        });
        localStorage.setItem('zenfocus_todos', JSON.stringify(todos));
    }

    loadTodos() {
        const saved = localStorage.getItem('zenfocus_todos');
        if (saved) {
            JSON.parse(saved).forEach(todo => {
                this.createTodoElement(todo.text, todo.completed, todo.subtasks || []);
            });
        }
    }

    // Drag and Drop Logic
    handleDragOver(e) {
        e.preventDefault();
        const draggingItem = document.querySelector('.dragging');
        if (!draggingItem) return;

        // Determine if we are dragging a main task or a subtask
        const isSubtask = draggingItem.classList.contains('subtask-item');
        const itemSelector = isSubtask ? '.subtask-item' : '.todo-item';
        
        // Find the closest container for this item type
        const container = draggingItem.parentElement;
        if (!container) return;

        const siblings = [...container.querySelectorAll(`${itemSelector}:not(.dragging)`)];
        
        const nextSibling = siblings.find(sibling => {
            const box = sibling.getBoundingClientRect();
            const offset = e.clientY - box.top - box.height / 2;
            return offset < 0;
        });

        container.insertBefore(draggingItem, nextSibling);
    }
}

// Initialize App
const app = new App();
