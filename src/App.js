import React, { useState, useEffect } from 'react';
import './App.css';

function App() {
  const [theme, setTheme] = useState('light');
  const [tasks, setTasks] = useState([]);
  const [input, setInput] = useState('');
  const [weather, setWeather] = useState(null);
  const [city, setCity] = useState('Hyderabad');
  const [isListening, setIsListening] = useState(false);
  const [error, setError] = useState('');
  
  const textColor = theme === 'light' ? '#1f2937' : '#f9fafb';

  // 1. Theme Persistence on Mount
  useEffect(() => {
    const saved = localStorage.getItem('theme') || 'light';
    setTheme(saved);
  }, []);

  // 2. Apply Theme Class & Save
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('theme', theme);
  }, [theme]);

  // 3. Load Tasks on Mount
  useEffect(() => {
    const savedTasks = localStorage.getItem('tasks');
    if (savedTasks) setTasks(JSON.parse(savedTasks));
  }, []);

  // 4. Save Tasks on Change
  useEffect(() => {
    localStorage.setItem('tasks', JSON.stringify(tasks));
  }, [tasks]);

  const addTask = () => {
    const trimmed = input.trim();
    if (trimmed) {
      setTasks(prev => [...prev, { id: Date.now(), text: trimmed, done: false }]);
      setInput('');
    }
  };

  const getWeather = async () => {
    try {
      const res = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?q=${city}&appid=503573ce866885bb1f8009eeed63ff3b&units=metric`
      );
      const data = await res.json();
      if (data.cod === 200) {
        setWeather(`${data.name}: ${data.main.temp}°C, ${data.weather[0].description}`);
      } else {
        setWeather('City not found');
      }
    } catch {
      setWeather('Network error');
    }
  };

  // 5. Speech Recognition Setup
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  const recognition = SpeechRecognition ? new SpeechRecognition() : null;

  const startListening = () => {
    if (!recognition) {
      setError('Speech not supported (use Chrome)');
      return;
    }
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = 'en-US';
    recognition.start();
    setIsListening(true);
    setError('');
  };

  const stopListening = () => {
    if (recognition) {
      recognition.stop();
      setIsListening(false);
    }
  };

  // 6. Voice Logic (UPDATED & ROBUST)
  useEffect(() => {
    if (!recognition) return;

    const handleResult = (event) => {
      // Get the latest result
      const lastResultIndex = event.results.length - 1;
      const command = event.results[lastResultIndex][0].transcript.toLowerCase().trim();
      
      console.log('🎤 Full command:', command);

      // Enhanced Task Parsing Logic
      if (command.includes('add task') || command.includes('new task') || command.includes('task')) {
        // Split by the keyword to get the text after it
        let taskText = '';
        if (command.includes('add task')) {
           taskText = command.split('add task')[1];
        } else if (command.includes('new task')) {
           taskText = command.split('new task')[1];
        } else if (command.includes('task')) { // Fallback for just "task buy milk"
           taskText = command.split('task')[1];
        }

        taskText = taskText ? taskText.trim() : '';
        
        // Clean up common prefixes if any remain
        taskText = taskText.replace(/^(is|to|for)\s+/i, '');

        if (taskText.length > 0) {
          console.log('➕ Adding task:', taskText);
          setTasks(prev => [...prev, { id: Date.now(), text: taskText, done: false }]);
        }
      } 
      // Other commands
      else if (command.includes('dark') || command.includes('night')) {
        setTheme('dark');
      } else if (command.includes('light') || command.includes('bright')) {
        setTheme('light');
      } else if (command.includes('weather')) {
        getWeather();
      } else if (command.includes('clear') || command.includes('delete all')) {
        setTasks([]);
        setWeather(null);
      }
    };

    recognition.onresult = handleResult;
    
    recognition.onerror = (e) => {
      console.error('Voice error:', e.error);
      setIsListening(false);
      setError('Mic stopped. Click start again.');
    };
    
    recognition.onend = () => {
      setIsListening(false);
    };

    return () => {
      if (recognition) recognition.stop();
    };
  }, [recognition]); // Correct dependencies

  return (
    <div style={{
      minHeight: '100vh',
      background: theme === 'light' 
        ? 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' 
        : 'linear-gradient(135deg, #1f2937 0%, #111827 100%)',
      padding: '2rem',
      fontFamily: 'system-ui, sans-serif',
      transition: 'background 0.3s ease'
    }}>
      <div style={{
        maxWidth: '500px',
        margin: '0 auto',
        background: theme === 'light' ? 'rgba(255,255,255,0.95)' : 'rgba(31,41,55,0.95)',
        borderRadius: '24px',
        padding: '2rem',
        boxShadow: '0 25px 50px rgba(0,0,0,0.25)',
        color: textColor,
        backdropFilter: 'blur(10px)'
      }}>
        <h1 style={{ textAlign: 'center', fontSize: '2.5rem', marginBottom: '1rem' }}>
          🎙️ Voice Dashboard
        </h1>

        {/* Voice Controls */}
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <button
            onClick={isListening ? stopListening : startListening}
            style={{
              padding: '1rem 2rem',
              fontSize: '1.2rem',
              background: isListening ? '#ef4444' : '#3B82F6',
              color: 'white',
              border: 'none',
              borderRadius: '50px',
              fontWeight: 'bold',
              cursor: 'pointer',
              boxShadow: '0 8px 25px rgba(0,0,0,0.3)',
              transition: 'all 0.2s'
            }}
          >
            {isListening ? '🛑 Stop Listening' : '🎤 Start Voice Commands'}
          </button>
          {error && <p style={{ marginTop: '0.5rem', color: '#ef4444', fontSize: '0.9rem' }}>{error}</p>}
        </div>

        {/* Theme Button */}
        <button
          onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          style={{
            width: '100%',
            padding: '0.75rem',
            backgroundColor: theme === 'light' ? '#8B5CF6' : '#7C3AED',
            color: 'white',
            border: 'none',
            borderRadius: '12px',
            fontSize: '1.1rem',
            fontWeight: '600',
            marginBottom: '1.5rem',
            cursor: 'pointer'
          }}
        >
          Switch to {theme === 'light' ? '🌙 Dark' : '☀️ Light'} Mode
        </button>

        {/* Task Input */}
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type or say 'add task...'"
            onKeyPress={(e) => e.key === 'Enter' && addTask()}
            style={{
              flex: 1,
              padding: '0.75rem 1rem',
              border: `2px solid ${theme === 'light' ? '#d1d5db' : '#4b5563'}`,
              borderRadius: '12px',
              fontSize: '1rem',
              background: theme === 'light' ? '#fff' : '#374151',
              color: textColor,
              outline: 'none'
            }}
          />
          <button onClick={addTask} style={{
            padding: '0.75rem 1.5rem',
            backgroundColor: '#8B5CF6',
            color: 'white',
            border: 'none',
            borderRadius: '12px',
            fontWeight: '600',
            cursor: 'pointer'
          }}>
            ➕
          </button>
        </div>

        {/* Task List */}
        <div style={{ maxHeight: '300px', overflowY: 'auto', marginBottom: '2rem' }}>
          {tasks.length === 0 && <p style={{textAlign: 'center', opacity: 0.7}}>No tasks yet.</p>}
          {tasks.map((task) => (
            <div key={task.id} style={{
              display: 'flex',
              alignItems: 'center',
              padding: '1rem',
              marginBottom: '0.5rem',
              background: theme === 'light' ? '#f9fafb' : '#374151',
              borderRadius: '12px',
              borderLeft: '4px solid #8B5CF6'
            }}>
              <input
                type="checkbox"
                checked={task.done}
                onChange={() => setTasks(tasks.map(t => t.id === task.id ? { ...t, done: !t.done } : t))}
                style={{ width: '20px', height: '20px', marginRight: '1rem', cursor: 'pointer' }}
              />
              <span style={{
                flex: 1,
                textDecoration: task.done ? 'line-through' : 'none',
                opacity: task.done ? 0.6 : 1,
                color: textColor
              }}>
                {task.text}
              </span>
            </div>
          ))}
        </div>

        {/* Weather Section */}
        <div style={{ marginTop: 'auto' }}>
          <button
            onClick={getWeather}
            style={{
              width: '100%',
              padding: '0.75rem',
              background: '#10B981',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              fontSize: '1.1rem',
              fontWeight: '600',
              cursor: 'pointer',
              boxShadow: '0 4px 12px rgba(16, 185, 129, 0.4)'
            }}
          >
            🌤️ Get Weather
          </button>
          {weather && (
            <div style={{
              marginTop: '1rem',
              padding: '1.5rem',
              background: theme === 'light' ? '#d1fae5' : '#064e3b',
              borderRadius: '12px',
              textAlign: 'center',
              fontSize: '1.2rem',
              fontWeight: '600',
              color: theme === 'light' ? '#065f46' : '#a7f3d0'
            }}>
              {weather}
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

export default App;
