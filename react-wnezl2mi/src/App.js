import React, { useState, useEffect } from 'react';
import './style.css';

const STORAGE_KEY = 'assignment-multiple-rooms';

function App() {
  const [rooms, setRooms] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(saved) ? saved : [];
    } catch {
      return [];
    }
  });

  const [roomName, setRoomName] = useState('');
  const [choiceName, setChoiceName] = useState('');
  const [guestName, setGuestName] = useState('');
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [message, setMessage] = useState('');
  const [result, setResult] = useState(null);

  const roomId = new URLSearchParams(window.location.search).get('room');
  const guestMode = Boolean(roomId);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(rooms));
  }, [rooms]);

  const currentRoom = rooms.find((room) => room.id === roomId);

  function createRoom() {
    const newRoom = {
      id: crypto.randomUUID(),
      name: '',
      choices: [],
      guests: [],
    };

    setRooms((prev) => [...prev, newRoom]);
    setSelectedRoom(newRoom.id);
    setMessage('Room created!');
  }

  function updateRoomName(id, name) {
    setRooms((prev) =>
      prev.map((room) => (room.id === id ? { ...room, name } : room))
    );
  }

  function addChoice() {
    if (!choiceName.trim() || !selectedRoom) return;

    setRooms((prev) =>
      prev.map((room) =>
        room.id === selectedRoom
          ? {
              ...room,
              choices: [
                ...room.choices,
                { id: crypto.randomUUID(), name: choiceName.trim() },
              ],
            }
          : room
      )
    );

    setChoiceName('');
  }

  function removeChoice(choiceId) {
    setRooms((prev) =>
      prev.map((room) =>
        room.id === selectedRoom
          ? {
              ...room,
              choices: room.choices.filter((c) => c.id !== choiceId),
            }
          : room
      )
    );
  }

  function deleteRoom(id) {
    if (!window.confirm('Delete this room and all its assignments?')) return;

    setRooms((prev) => prev.filter((room) => room.id !== id));
    if (selectedRoom === id) setSelectedRoom(null);
  }

  function copyRoomLink(id) {
    const link = `${window.location.origin}${window.location.pathname}?room=${id}`;

    navigator.clipboard
      .writeText(link)
      .then(() => setMessage('Room link copied!'))
      .catch(() => setMessage(link));
  }

  function drawChoice() {
    if (!guestName.trim()) {
      setMessage('Please enter your name first.');
      return;
    }

    if (!currentRoom) {
      setMessage('Room not found.');
      return;
    }

    const existing = currentRoom.guests.find(
      (guest) => guest.name.toLowerCase() === guestName.trim().toLowerCase()
    );

    if (existing) {
      setResult(existing.choice);
      setMessage('You already have an assignment.');
      return;
    }

    const available = currentRoom.choices.filter(
      (choice) =>
        !currentRoom.guests.some((guest) => guest.choice.id === choice.id)
    );

    if (available.length === 0) {
      setMessage('No available choices left.');
      return;
    }

    const randomChoice =
      available[Math.floor(Math.random() * available.length)];

    const newGuest = {
      id: crypto.randomUUID(),
      name: guestName.trim(),
      choice: randomChoice,
    };

    setRooms((prev) =>
      prev.map((room) =>
        room.id === roomId
          ? { ...room, guests: [...room.guests, newGuest] }
          : room
      )
    );

    setResult(randomChoice);
    setMessage('Your assignment is ready!');
  }

  function manuallyAssign(guest, choiceId) {
    const room = rooms.find((r) => r.id === selectedRoom);
    const choice = room?.choices.find((c) => c.id === choiceId);

    if (!choice) return;

    const alreadyTaken = room.guests.some(
      (g) => g.choice.id === choiceId && g.id !== guest.id
    );

    if (alreadyTaken) {
      setMessage('That choice is already assigned.');
      return;
    }

    setRooms((prev) =>
      prev.map((r) =>
        r.id === selectedRoom
          ? {
              ...r,
              guests: r.guests.map((g) =>
                g.id === guest.id ? { ...g, choice } : g
              ),
            }
          : r
      )
    );

    setMessage('Assignment updated.');
  }

  function removeGuest(guestId) {
    setRooms((prev) =>
      prev.map((room) =>
        room.id === selectedRoom
          ? {
              ...room,
              guests: room.guests.filter((g) => g.id !== guestId),
            }
          : room
      )
    );
  }

  if (guestMode) {
    if (!currentRoom) {
      return (
        <main className="page">
          <section className="panel">
            <h2>Room not found</h2>
            <p>This room link may be incorrect.</p>
          </section>
        </main>
      );
    }

    return (
      <main className="page guest-page">
        <section className="panel guest-panel">
          <div className="logo">RANDOM ASSIGNMENT</div>

          <h1>{currentRoom.name || 'Assignment Room'}</h1>
          <p className="muted">Enter your name and draw your assignment.</p>

          <input
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            placeholder="Enter your name"
          />

          <button onClick={drawChoice}>Draw My Assignment</button>

          {message && <p className="message">{message}</p>}

          {result && (
            <div className="result">
              <p>Your assigned choice:</p>
              <h2>{result.name}</h2>
            </div>
          )}

          <p className="small-note">
            Your assignment is saved in this browser.
          </p>
        </section>
      </main>
    );
  }

  const room = rooms.find((r) => r.id === selectedRoom);

  return (
    <main className="page">
      <header className="topbar">
        <div>
          <div className="logo">RANDOM ASSIGNMENT</div>
          <p className="muted">Room Management</p>
        </div>
        <button onClick={createRoom}>+ Create Room</button>
      </header>

      <div className="dashboard">
        <aside className="panel room-list">
          <h2>Your Rooms</h2>

          {rooms.length === 0 && <p className="muted">No rooms created yet.</p>}

          {rooms.map((r) => (
            <div
              key={r.id}
              className={`room-item ${selectedRoom === r.id ? 'active' : ''}`}
            >
              <button
                className="room-select"
                onClick={() => {
                  setSelectedRoom(r.id);
                  setMessage('');
                }}
              >
                {r.name || 'Untitled Room'}
              </button>

              <button
                className="delete-button"
                onClick={() => deleteRoom(r.id)}
              >
                Delete
              </button>
            </div>
          ))}
        </aside>

        <section className="panel room-editor">
          {!room ? (
            <div className="empty-state">
              <h2>Welcome!</h2>
              <p>Create a room to get started.</p>
              <button onClick={createRoom}>Create Your First Room</button>
            </div>
          ) : (
            <>
              <h2>Room Settings</h2>

              <label>Room Title</label>
              <input
                value={room.name}
                onChange={(e) => updateRoomName(room.id, e.target.value)}
                placeholder="Enter room title"
              />

              <button
                className="secondary-button"
                onClick={() => copyRoomLink(room.id)}
              >
                Copy Guest Room Link
              </button>

              <div className="divider" />

              <h2>Choices</h2>
              <div className="add-choice">
                <input
                  value={choiceName}
                  onChange={(e) => setChoiceName(e.target.value)}
                  placeholder="Enter a choice"
                />
                <button onClick={addChoice}>Add</button>
              </div>

              {room.choices.length === 0 && (
                <p className="muted">No choices added yet.</p>
              )}

              {room.choices.map((choice) => (
                <div className="choice-item" key={choice.id}>
                  <span>{choice.name}</span>
                  <button
                    className="delete-button"
                    onClick={() => removeChoice(choice.id)}
                  >
                    Remove
                  </button>
                </div>
              ))}

              <div className="divider" />

              <h2>Guest Assignments</h2>

              <div className="stats">
                <div>
                  <strong>{room.guests.length}</strong>
                  <span>Assigned guests</span>
                </div>
                <div>
                  <strong>{room.choices.length}</strong>
                  <span>Total choices</span>
                </div>
              </div>

              {room.guests.length === 0 && (
                <p className="muted">No guests have drawn yet.</p>
              )}

              {room.guests.map((guest) => {
                const availableChoices = room.choices.filter(
                  (c) =>
                    !room.guests.some(
                      (g) => g.choice.id === c.id && g.id !== guest.id
                    )
                );

                return (
                  <div className="guest-item" key={guest.id}>
                    <div>
                      <strong>{guest.name}</strong>
                      <p>{guest.choice.name}</p>
                    </div>

                    <div className="guest-actions">
                      <select
                        value={guest.choice.id}
                        onChange={(e) => manuallyAssign(guest, e.target.value)}
                      >
                        <option value={guest.choice.id}>
                          {guest.choice.name}
                        </option>
                        {availableChoices
                          .filter((c) => c.id !== guest.choice.id)
                          .map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                      </select>

                      <button
                        className="delete-button"
                        onClick={() => removeGuest(guest.id)}
                      >
                        Release
                      </button>
                    </div>
                  </div>
                );
              })}
            </>
          )}

          {message && <p className="message">{message}</p>}
        </section>
      </div>
    </main>
  );
}

export default App;
