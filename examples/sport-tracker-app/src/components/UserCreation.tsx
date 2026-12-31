import React, { useEffect, useState } from "react";
import type { User } from "../db/database";

interface UserCreationProps {
  onUserCreate: (user: User) => void;
  onUserRestore: (user: User) => void;
  currentUser: User | null;
}

/**
 * DEMO ONLY: never use a SQLite Cloud API key in client-side code
 * for a real app.
 */
const fetchRemoteUsers = async (): Promise<User[]> => {
  const {
    VITE_SQLITECLOUD_API_URL,
    VITE_SQLITECLOUD_DATABASE,
    VITE_SQLITECLOUD_API_KEY,
  } = import.meta.env;

  const response = await fetch(
    `${VITE_SQLITECLOUD_API_URL}/v2/weblite/${VITE_SQLITECLOUD_DATABASE}/users_sport`,
    {
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${VITE_SQLITECLOUD_API_KEY || ""}`,
      },
    }
  );

  if (!response.ok) {
    throw new Error(`Failed to fetch users: ${response.status}`);
  }

  const result = await response.json();
  const users = result.data ?? result;

  if (!Array.isArray(users)) {
    throw new Error("Unexpected response from SQLite Cloud");
  }

  return users as User[];
};

const UserCreation: React.FC<UserCreationProps> = ({
  onUserCreate,
  onUserRestore,
  currentUser,
}) => {
  const [userName, setUserName] = useState("");
  const [remoteUsers, setRemoteUsers] = useState<User[]>([]);
  const [selectedRemoteUser, setSelectedRemoteUser] = useState("");
  const [isLoadingRemoteUsers, setIsLoadingRemoteUsers] = useState(false);

  useEffect(() => {
    const loadRemoteUsers = async () => {
      setIsLoadingRemoteUsers(true);
      try {
        setRemoteUsers(await fetchRemoteUsers());
      } catch (error) {
        console.error("Failed to load remote users:", error);
      } finally {
        setIsLoadingRemoteUsers(false);
      }
    };

    loadRemoteUsers();
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!userName.trim()) return;

    onUserCreate({ id: "", name: userName.trim() } as User);
    setUserName("");
  };

  const handleRestore = () => {
    const userToRestore = remoteUsers.find(
      (user) => user.id === selectedRemoteUser
    );
    if (!userToRestore) return;

    onUserRestore(userToRestore);
    setSelectedRemoteUser("");
  };

  if (currentUser && currentUser.name) {
    return null;
  }

  return (
    <div className="user-creation">
      <div className="user-actions">
        <div className="create-user-section">
          <form onSubmit={handleSubmit} className="user-form">
            <input
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="Enter your name"
              className="user-input"
              required
            />
            <button
              type="submit"
              className="btn-create-user"
              disabled={!userName.trim()}
            >
              Create User
            </button>
          </form>
        </div>

        <div className="restore-user-section">
          <div className="restore-form">
            <select
              value={selectedRemoteUser}
              onChange={(e) => setSelectedRemoteUser(e.target.value)}
              className="user-selector"
              disabled={isLoadingRemoteUsers}
            >
              <option value="">
                {isLoadingRemoteUsers
                  ? "Loading users..."
                  : "Select user to restore"}
              </option>
              {remoteUsers.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name} [{user.id.slice(0, 6)}]
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleRestore}
              className="btn-restore-user"
              disabled={!selectedRemoteUser || isLoadingRemoteUsers}
            >
              Restore from cloud
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserCreation;
