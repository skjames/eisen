import React, { useState, useEffect, useRef } from 'react';

const EisenhowerApp = () => {
  const [tasks, setTasks] = useState([]);
  const [editorText, setEditorText] = useState('');
  const [view, setView] = useState('editor'); // 'editor' or 'matrix'
  const [showCompleted, setShowCompleted] = useState(false);
  const [darkMode, setDarkMode] = useState(true);
  
  // Pomodoro state
  const [pomodoroTime, setPomodoroTime] = useState(25 * 60); // seconds
  const [pomodoroRunning, setPomodoroRunning] = useState(false);
  const [pomodoroMode, setPomodoroMode] = useState('work'); // 'work', 'break', 'longBreak'
  const [pomodoroSettings, setPomodoroSettings] = useState({
    work: 25,
    break: 5,
    longBreak: 15,
  });
  const [showPomodoroGuide, setShowPomodoroGuide] = useState(false);
  const intervalRef = useRef(null);

  // Theme colors - flat, desaturated
  const theme = darkMode ? {
    bg: '#25252d',
    bgAlt: '#1d1d24',
    surface: 'rgba(255,255,255,0.06)',
    surfaceHover: 'rgba(255,255,255,0.1)',
    text: 'rgba(255,255,255,0.9)',
    textMuted: 'rgba(255,255,255,0.5)',
    textFaint: 'rgba(255,255,255,0.3)',
    border: 'rgba(255,255,255,0.1)',
    quadrants: {
      doFirst: '#b85a4a',
      schedule: '#b8944a',
      delegate: '#5a8a6a',
      eliminate: '#6a7a8a',
    }
  } : {
    bg: '#e8e0d4',
    bgAlt: '#ddd5c8',
    surface: 'rgba(0,0,0,0.06)',
    surfaceHover: 'rgba(0,0,0,0.1)',
    text: 'rgba(0,0,0,0.85)',
    textMuted: 'rgba(0,0,0,0.5)',
    textFaint: 'rgba(0,0,0,0.3)',
    border: 'rgba(0,0,0,0.1)',
    quadrants: {
      doFirst: '#c4675a',
      schedule: '#c4a05a',
      delegate: '#6a9a7a',
      eliminate: '#7a8a9a',
    }
  };

  // Load from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('eisenhower-tasks');
    const savedText = localStorage.getItem('eisenhower-editor');
    const savedDarkMode = localStorage.getItem('eisenhower-darkmode');
    if (saved) setTasks(JSON.parse(saved));
    if (savedText) setEditorText(savedText);
    if (savedDarkMode !== null) setDarkMode(JSON.parse(savedDarkMode));
  }, []);

  // Save to localStorage on changes
  useEffect(() => {
    localStorage.setItem('eisenhower-tasks', JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem('eisenhower-editor', editorText);
  }, [editorText]);

  useEffect(() => {
    localStorage.setItem('eisenhower-darkmode', JSON.stringify(darkMode));
  }, [darkMode]);

  // Pomodoro timer logic
  useEffect(() => {
    if (pomodoroRunning && pomodoroTime > 0) {
      intervalRef.current = setInterval(() => {
        setPomodoroTime(t => t - 1);
      }, 1000);
    } else if (pomodoroTime === 0 && pomodoroRunning) {
      setPomodoroRunning(false);
      // Auto-advance: work → break
      if (pomodoroMode === 'work') {
        setPomodoroMode('break');
        setPomodoroTime(pomodoroSettings.break * 60);
      }
    }
    return () => clearInterval(intervalRef.current);
  }, [pomodoroRunning, pomodoroTime, pomodoroMode, pomodoroSettings]);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const resetPomodoro = (mode = pomodoroMode) => {
    setPomodoroRunning(false);
    setPomodoroMode(mode);
    setPomodoroTime(pomodoroSettings[mode] * 60);
  };

  const parseTaskFromLine = (line) => {
    const taskMatch = line.match(/^[-*]\s*\[(.)\]\s*(.+)$/);
    if (!taskMatch) return null;
    
    const completed = taskMatch[1] === 'x' || taskMatch[1] === 'X';
    let text = taskMatch[2];
    
    const dueMatch = text.match(/@due:(\S+)/);
    const notesMatch = text.match(/#notes:(.+?)(?=@|#|$)/);
    const urgentMatch = text.match(/@urgent/i);
    const importantMatch = text.match(/@important/i);
    
    let displayText = text
      .replace(/@due:\S+/g, '')
      .replace(/#notes:.+?(?=@|#|$)/g, '')
      .replace(/@urgent/gi, '')
      .replace(/@important/gi, '')
      .trim();
    
    return {
      id: Date.now() + Math.random(),
      text: displayText,
      due: dueMatch ? dueMatch[1] : null,
      notes: notesMatch ? notesMatch[1].trim() : null,
      urgent: !!urgentMatch,
      important: !!importantMatch,
      completed,
      raw: line
    };
  };

  const addTaskFromEditor = () => {
    const lines = editorText.split('\n');
    const newTasks = [];
    const remainingLines = [];
    
    lines.forEach(line => {
      const parsed = parseTaskFromLine(line.trim());
      if (parsed && !parsed.completed) {
        const exists = tasks.some(t => t.text === parsed.text && !t.completed);
        if (!exists) {
          newTasks.push(parsed);
        } else {
          remainingLines.push(line);
        }
      } else if (line.trim()) {
        remainingLines.push(line);
      }
    });
    
    if (newTasks.length > 0) {
      setTasks([...tasks, ...newTasks]);
      setEditorText(remainingLines.join('\n'));
    }
  };

  const toggleTaskProperty = (taskId, property) => {
    setTasks(tasks.map(t => 
      t.id === taskId ? { ...t, [property]: !t[property] } : t
    ));
  };

  const completeTask = (taskId) => {
    setTasks(tasks.map(t => 
      t.id === taskId ? { ...t, completed: true, completedAt: new Date().toISOString() } : t
    ));
  };

  const uncompleteTask = (taskId) => {
    setTasks(tasks.map(t => 
      t.id === taskId ? { ...t, completed: false, completedAt: null } : t
    ));
  };

  const deleteTask = (taskId) => {
    setTasks(tasks.filter(t => t.id !== taskId));
  };

  const getQuadrantTasks = (urgent, important) => {
    return tasks.filter(t => 
      !t.completed && 
      t.urgent === urgent && 
      t.important === important
    );
  };

  const completedTasks = tasks.filter(t => t.completed);
  const activeTasks = tasks.filter(t => !t.completed);

  const quadrantConfig = [
    { urgent: true, important: true, label: 'Do First', subtitle: 'Urgent & Important', colorKey: 'doFirst' },
    { urgent: false, important: true, label: 'Schedule', subtitle: 'Important, Not Urgent', colorKey: 'schedule' },
    { urgent: true, important: false, label: 'Delegate', subtitle: 'Urgent, Not Important', colorKey: 'delegate' },
    { urgent: false, important: false, label: 'Eliminate', subtitle: 'Neither', colorKey: 'eliminate' },
  ];

  const TaskItem = ({ task, inMatrix = false }) => (
    <div style={{
      display: 'flex',
      alignItems: 'flex-start',
      gap: '10px',
      padding: inMatrix ? '8px 0' : '12px 0',
      borderBottom: `1px solid ${theme.border}`,
    }}>
      <button
        onClick={() => task.completed ? uncompleteTask(task.id) : completeTask(task.id)}
        style={{
          width: '20px',
          height: '20px',
          borderRadius: '4px',
          border: `2px solid ${inMatrix ? 'rgba(255,255,255,0.4)' : theme.textMuted}`,
          background: task.completed ? theme.surfaceHover : 'transparent',
          cursor: 'pointer',
          flexShrink: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: inMatrix ? 'white' : theme.text,
          fontSize: '12px',
          marginTop: '2px',
        }}
      >
        {task.completed && '✓'}
      </button>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          fontSize: inMatrix ? '13px' : '15px',
          color: inMatrix ? 'rgba(255,255,255,0.95)' : theme.text,
          textDecoration: task.completed ? 'line-through' : 'none',
          opacity: task.completed ? 0.6 : 1,
        }}>
          {task.text}
        </div>
        {(task.due || task.notes) && (
          <div style={{ 
            fontSize: '11px', 
            color: inMatrix ? 'rgba(255,255,255,0.5)' : theme.textMuted,
            marginTop: '4px',
          }}>
            {task.due && <span style={{ marginRight: '10px' }}>📅 {task.due}</span>}
            {task.notes && <span>📝 {task.notes}</span>}
          </div>
        )}
        {!inMatrix && !task.completed && (
          <div style={{ display: 'flex', gap: '8px', marginTop: '8px', flexWrap: 'wrap' }}>
            <button
              onClick={() => toggleTaskProperty(task.id, 'urgent')}
              style={{
                padding: '4px 10px',
                borderRadius: '12px',
                border: 'none',
                fontSize: '11px',
                fontWeight: '600',
                cursor: 'pointer',
                background: task.urgent ? theme.quadrants.doFirst : theme.surface,
                color: task.urgent ? 'white' : theme.text,
              }}
            >
              {task.urgent ? '⚡ Urgent' : 'Urgent'}
            </button>
            <button
              onClick={() => toggleTaskProperty(task.id, 'important')}
              style={{
                padding: '4px 10px',
                borderRadius: '12px',
                border: 'none',
                fontSize: '11px',
                fontWeight: '600',
                cursor: 'pointer',
                background: task.important ? theme.quadrants.schedule : theme.surface,
                color: task.important ? 'white' : theme.text,
              }}
            >
              {task.important ? '⭐ Important' : 'Important'}
            </button>
            <button
              onClick={() => deleteTask(task.id)}
              style={{
                padding: '4px 10px',
                borderRadius: '12px',
                border: 'none',
                fontSize: '11px',
                cursor: 'pointer',
                background: theme.surface,
                color: theme.textMuted,
                marginLeft: 'auto',
              }}
            >
              ×
            </button>
          </div>
        )}
      </div>
    </div>
  );

  const getDueSoonTasks = () => {
    const now = new Date();
    const threeDaysFromNow = new Date(now);
    threeDaysFromNow.setDate(threeDaysFromNow.getDate() + 3);
    
    return tasks.filter(t => {
      if (t.completed || !t.due) return false;
      const dueDate = new Date(t.due);
      return dueDate <= threeDaysFromNow;
    }).sort((a, b) => new Date(a.due) - new Date(b.due));
  };

  const formatDueLabel = (dueStr) => {
    const due = new Date(dueStr);
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    due.setHours(0, 0, 0, 0);
    
    const diffDays = Math.floor((due - now) / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return { label: `${Math.abs(diffDays)}d overdue`, overdue: true };
    if (diffDays === 0) return { label: 'Today', overdue: false };
    if (diffDays === 1) return { label: 'Tomorrow', overdue: false };
    return { label: `${diffDays}d`, overdue: false };
  };

  const DueSoonPanel = () => {
    const dueSoonTasks = getDueSoonTasks();
    
    return (
      <div style={{
        flex: 1,
        background: theme.surface,
        borderRadius: '12px',
        padding: '16px',
      }}>
        <h3 style={{
          fontSize: '13px',
          fontWeight: '500',
          color: theme.textMuted,
          textTransform: 'uppercase',
          letterSpacing: '1px',
          marginBottom: '12px',
        }}>
          Due Soon
        </h3>
        
        {dueSoonTasks.length === 0 ? (
          <p style={{ 
            fontSize: '13px', 
            color: theme.textFaint,
            fontStyle: 'italic',
          }}>
            Nothing due in the next 3 days
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {dueSoonTasks.map(task => {
              const { label, overdue } = formatDueLabel(task.due);
              return (
                <div 
                  key={task.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '8px 10px',
                    background: overdue ? `${theme.quadrants.doFirst}22` : theme.bgAlt,
                    borderRadius: '8px',
                    borderLeft: `3px solid ${overdue ? theme.quadrants.doFirst : theme.quadrants.schedule}`,
                  }}
                >
                  <button
                    onClick={() => completeTask(task.id)}
                    style={{
                      width: '18px',
                      height: '18px',
                      borderRadius: '4px',
                      border: `2px solid ${theme.textMuted}`,
                      background: 'transparent',
                      cursor: 'pointer',
                      flexShrink: 0,
                    }}
                  />
                  <span style={{ 
                    flex: 1, 
                    fontSize: '13px',
                    color: theme.text,
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>
                    {task.text}
                  </span>
                  <span style={{
                    fontSize: '11px',
                    fontWeight: '600',
                    color: overdue ? theme.quadrants.doFirst : theme.quadrants.schedule,
                    flexShrink: 0,
                  }}>
                    {label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const PomodoroTimer = () => (
    <div style={{
      background: theme.surface,
      borderRadius: '12px',
      padding: '20px 24px',
      height: '100%',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      position: 'relative',
    }}>
      {/* Help button */}
      <button
        onClick={() => setShowPomodoroGuide(!showPomodoroGuide)}
        style={{
          position: 'absolute',
          top: '12px',
          right: '12px',
          width: '22px',
          height: '22px',
          borderRadius: '50%',
          border: `1px solid ${theme.border}`,
          background: 'transparent',
          color: theme.textMuted,
          fontSize: '12px',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        ?
      </button>

      {/* Guide popup */}
      {showPomodoroGuide && (
        <div style={{
          position: 'absolute',
          top: '40px',
          right: '12px',
          width: '240px',
          background: theme.bgAlt,
          border: `1px solid ${theme.border}`,
          borderRadius: '8px',
          padding: '12px',
          fontSize: '12px',
          lineHeight: '1.5',
          color: theme.textMuted,
          zIndex: 10,
        }}>
          <strong style={{ color: theme.text, fontSize: '13px' }}>Pomodoro Technique</strong>
          <ol style={{ margin: '8px 0 0 16px', padding: 0 }}>
            <li>Work for 25 minutes</li>
            <li>Take a 5-min break</li>
            <li>After 4 cycles, take a 15–30 min long break</li>
          </ol>
          <p style={{ marginTop: '8px', color: theme.textFaint, fontSize: '11px' }}>
            Long breaks prevent burnout across a full session.
          </p>
        </div>
      )}

      {/* Mode selector row */}
      <div style={{ 
        display: 'flex', 
        alignItems: 'center',
        justifyContent: 'center',
        gap: '8px',
      }}>
        {[
          { key: 'work', label: 'Work' },
          { key: 'break', label: 'Break' },
          { key: 'longBreak', label: 'Long Break' },
        ].map(({ key, label }) => (
          <button
            key={key}
            onClick={() => resetPomodoro(key)}
            style={{
              padding: '8px 16px',
              borderRadius: '20px',
              border: 'none',
              fontSize: '13px',
              fontWeight: '500',
              cursor: 'pointer',
              background: pomodoroMode === key ? theme.quadrants.doFirst : 'transparent',
              color: pomodoroMode === key ? 'white' : theme.textMuted,
              fontFamily: 'inherit',
            }}
          >
            {label}
          </button>
        ))}
      </div>
      
      {/* Timer display */}
      <div style={{
        fontSize: '56px',
        fontWeight: '400',
        fontFamily: "'JetBrains Mono', monospace",
        textAlign: 'center',
        color: theme.text,
        letterSpacing: '2px',
      }}>
        {formatTime(pomodoroTime)}
      </div>
      
      {/* Control buttons */}
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between',
        gap: '12px',
      }}>
        <button
          onClick={() => setPomodoroRunning(!pomodoroRunning)}
          style={{
            padding: '10px 28px',
            borderRadius: '20px',
            border: 'none',
            fontSize: '14px',
            fontWeight: '500',
            cursor: 'pointer',
            background: theme.quadrants.doFirst,
            color: 'white',
            fontFamily: 'inherit',
          }}
        >
          {pomodoroRunning ? 'Pause' : 'Start'}
        </button>
        <button
          onClick={() => resetPomodoro()}
          style={{
            padding: '10px 28px',
            borderRadius: '20px',
            border: 'none',
            fontSize: '14px',
            fontWeight: '500',
            cursor: 'pointer',
            background: theme.surfaceHover,
            color: theme.text,
            fontFamily: 'inherit',
          }}
        >
          Reset
        </button>
      </div>
    </div>
  );

  return (
    <div style={{
      minHeight: '100vh',
      background: theme.bg,
      fontFamily: "'Outfit', system-ui, sans-serif",
      color: theme.text,
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');
        
        * { box-sizing: border-box; margin: 0; padding: 0; }
        textarea:focus, button:focus, input:focus { outline: none; }
        
        input[type="number"]::-webkit-inner-spin-button,
        input[type="number"]::-webkit-outer-spin-button {
          -webkit-appearance: none;
          margin: 0;
        }
        input[type="number"] { -moz-appearance: textfield; }
      `}</style>

      {/* Header */}
      <header style={{
        padding: '16px 32px',
        borderBottom: `1px solid ${theme.border}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
        <h1 style={{ 
          fontSize: '20px', 
          fontWeight: '600',
          letterSpacing: '-0.5px',
        }}>
          Tasks
        </h1>
        
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <button
            onClick={() => setView(view === 'editor' ? 'matrix' : 'editor')}
            style={{
              padding: '8px 16px',
              background: theme.surface,
              border: 'none',
              borderRadius: '8px',
              color: theme.text,
              fontSize: '13px',
              cursor: 'pointer',
              fontFamily: 'inherit',
              fontWeight: '500',
            }}
          >
            {view === 'editor' ? 'Matrix' : 'Editor'}
          </button>
          
          <button
            onClick={() => setDarkMode(!darkMode)}
            style={{
              padding: '8px 12px',
              background: theme.surface,
              border: 'none',
              borderRadius: '8px',
              color: theme.text,
              fontSize: '14px',
              cursor: 'pointer',
            }}
          >
            {darkMode ? '☀' : '☾'}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main style={{ padding: '32px', maxWidth: '900px', margin: '0 auto' }}>
        
        {view === 'editor' ? (
          <>
            <div style={{ 
              display: 'flex', 
              gap: '16px', 
              marginBottom: '24px',
              alignItems: 'stretch',
            }}>
              <div style={{ flex: 1 }}>
                <PomodoroTimer />
              </div>
              <DueSoonPanel />
            </div>
            
            {/* Editor */}
            <div style={{ marginBottom: '24px' }}>
              <textarea
                value={editorText}
                onChange={(e) => setEditorText(e.target.value)}
                placeholder={`Enter tasks using markdown-style syntax:

- [ ] Write quarterly report @urgent @important @due:2025-01-15
- [ ] Call dentist @urgent #notes:Morning appointments preferred
- [ ] Read industry newsletter @important
- [ ] Clean desk`}
                style={{
                  width: '100%',
                  height: '400px',
                  background: theme.bgAlt,
                  border: `1px solid ${theme.border}`,
                  borderRadius: '12px',
                  padding: '16px',
                  color: theme.text,
                  fontFamily: "'JetBrains Mono', monospace",
                  fontSize: '14px',
                  lineHeight: '1.7',
                  resize: 'vertical',
                }}
              />
              <div style={{ 
                display: 'flex', 
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: '12px' 
              }}>
                <div style={{ 
                  fontSize: '12px', 
                  color: theme.textFaint,
                }}>
                  <code style={{ 
                    background: theme.surface, 
                    padding: '2px 6px', 
                    borderRadius: '4px',
                    fontFamily: "'JetBrains Mono', monospace",
                    marginRight: '6px',
                  }}>@urgent</code>
                  <code style={{ 
                    background: theme.surface, 
                    padding: '2px 6px', 
                    borderRadius: '4px',
                    fontFamily: "'JetBrains Mono', monospace",
                    marginRight: '6px',
                  }}>@important</code>
                  <code style={{ 
                    background: theme.surface, 
                    padding: '2px 6px', 
                    borderRadius: '4px',
                    fontFamily: "'JetBrains Mono', monospace",
                    marginRight: '6px',
                  }}>@due:YYYY-MM-DD</code>
                  <code style={{ 
                    background: theme.surface, 
                    padding: '2px 6px', 
                    borderRadius: '4px',
                    fontFamily: "'JetBrains Mono', monospace",
                  }}>#notes:text</code>
                </div>
                <button
                  onClick={addTaskFromEditor}
                  style={{
                    padding: '10px 20px',
                    background: theme.quadrants.doFirst,
                    border: 'none',
                    borderRadius: '8px',
                    color: 'white',
                    fontSize: '14px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                  }}
                >
                  Add Tasks
                </button>
              </div>
            </div>

            {/* Task List */}
            {activeTasks.length > 0 && (
              <div style={{ marginBottom: '32px' }}>
                <h2 style={{ 
                  fontSize: '13px', 
                  fontWeight: '500',
                  color: theme.textMuted,
                  textTransform: 'uppercase',
                  letterSpacing: '1px',
                  marginBottom: '16px',
                }}>
                  Active ({activeTasks.length})
                </h2>
                {activeTasks.map(task => (
                  <TaskItem key={task.id} task={task} />
                ))}
              </div>
            )}

            {/* Completed Tasks */}
            {completedTasks.length > 0 && (
              <div>
                <button
                  onClick={() => setShowCompleted(!showCompleted)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: theme.textMuted,
                    fontSize: '13px',
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                    padding: '8px 0',
                    textTransform: 'uppercase',
                    letterSpacing: '1px',
                    fontWeight: '500',
                  }}
                >
                  {showCompleted ? '▼' : '▶'} Completed ({completedTasks.length})
                </button>
                {showCompleted && (
                  <div style={{ marginTop: '12px' }}>
                    {completedTasks.map(task => (
                      <TaskItem key={task.id} task={task} />
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        ) : (
          /* Matrix View */
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '16px',
          }}>
            {quadrantConfig.map((q, i) => {
              const quadrantTasks = getQuadrantTasks(q.urgent, q.important);
              return (
                <div
                  key={i}
                  style={{
                    background: theme.quadrants[q.colorKey],
                    borderRadius: '16px',
                    padding: '20px',
                    minHeight: '220px',
                  }}
                >
                  <div style={{ marginBottom: '16px' }}>
                    <h3 style={{ 
                      fontSize: '18px', 
                      fontWeight: '600',
                      marginBottom: '4px',
                      color: 'white',
                    }}>
                      {q.label}
                    </h3>
                    <p style={{ 
                      fontSize: '12px', 
                      color: 'rgba(255,255,255,0.6)',
                    }}>
                      {q.subtitle}
                    </p>
                  </div>
                  
                  {quadrantTasks.length === 0 ? (
                    <p style={{ 
                      fontSize: '13px', 
                      color: 'rgba(255,255,255,0.4)',
                      fontStyle: 'italic',
                    }}>
                      No tasks
                    </p>
                  ) : (
                    <div>
                      {quadrantTasks.map(task => (
                        <TaskItem key={task.id} task={task} inMatrix={true} />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
};

export default EisenhowerApp;
