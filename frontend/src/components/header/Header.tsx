
import "./Header.css";

import { Link } from "react-router";

import { IoNotificationsOutline, IoPersonCircleOutline } from "react-icons/io5";
import { FiLogOut } from "react-icons/fi";

import GamevaultLogo from "../../assets/logo/GamevaultLogo";
import ProfileThemeToggle from "../profile/profileThemeToggle/ProfileThemeToggle";

import { useEffect, useRef, useState } from "react";

const formatTimestamp = (date: Date | string | number) => {
  const value = new Date(date);

  return {
    day: new Intl.DateTimeFormat("en-US", {
      weekday: "short",
    }).format(value),

    time: new Intl.DateTimeFormat("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(value),
  };
};

// ! DUMMY DATA: replace with the signed-in user from GET /api/auth/me
const dummyUser = {
  displayName: "Nova Strider",
  initial: "N",
  hasUnreadNotifications: true,
};

const dummyNotifications = [
  {
    id: 1,
    message: "Lorem ipsum Lorem ipsum Lorem ipsum",
    createdAt: new Date(),
  },
  {
    id: 2,
    message: "Your profile has been updated.",
    createdAt: new Date(),
  },
  {
    id: 3,
    message: "A new game has been added to your wishlist.",
    createdAt: new Date(),
  },
  {
    id: 4,
    message: "You have received a new message.",
    createdAt: new Date(),
  },
];

export default function Header() {
  const [openHeaderOptions, setOpenHeaderOptions] = useState(false);
  const [openNotifications, setOpenNotifications] = useState(false);

  const notificationRef = useRef<HTMLDivElement | null>(null);
  const profileOptionsRef = useRef<HTMLDivElement | null>(null);

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target;

      if (!(target instanceof Node)) return;

      if (
        notificationRef.current &&
        !notificationRef.current.contains(target)
      ) {
        setOpenNotifications(false);
      }

      if (
        profileOptionsRef.current &&
        !profileOptionsRef.current.contains(target)
      ) {
        setOpenHeaderOptions(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <header className="private-header">
      <Link
        to="/dashboard"
        className="private-header-logo"
        aria-label="Game Vault dashboard"
      >
        <GamevaultLogo height={72} width={72} />
      </Link>

      <div className="private-header-actions">

        {/* Notifications */}
        <div
          className="notification-container"
          ref={notificationRef}
        >
          <div
            className="private-header-bell"
            aria-label="Notifications"
            role="button"
            tabIndex={0}
            onClick={() => {
              setOpenNotifications((prev) => !prev);
              setOpenHeaderOptions(false);
            }}
          >
            <IoNotificationsOutline size={26} />

            {dummyUser.hasUnreadNotifications && (
              <span className="private-header-unread" />
            )}
          </div>

          <div
            className="notifications-popup"
            style={{
              display: openNotifications ? "block" : "none",
            }}
          >
            <ul>
              {dummyNotifications.map((notification) => {
                const timestamp = formatTimestamp(notification.createdAt);

                return (
                  <li key={notification.id}>
                    <span className="notification-icon">
                      <IoNotificationsOutline
                        size={28}
                        color="var(--color-accent)"
                      />
                    </span>

                    <p>{notification.message}</p>

                    <div className="notification-timestamp">
                      <span>{timestamp.day}</span>
                      <span>{timestamp.time}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>

        {/* Profile Options */}
        <div
          className="profile-options-container"
          ref={profileOptionsRef}
        >
          <div
            className="private-header-user"
            role="button"
            tabIndex={0}
            onClick={() => {
              setOpenHeaderOptions((prev) => !prev);
              setOpenNotifications(false);
            }}
          >
            <span className="private-header-avatar">
              {dummyUser.initial}
            </span>

            <span className="private-header-name">
              {dummyUser.displayName}
            </span>
          </div>

          <div
            className="header-profile-options"
            style={{
              display: openHeaderOptions ? "block" : "none",
            }}
          >
            <ul>
              <li>
                <Link to="/profile" className="li-link">
                  Profile <IoPersonCircleOutline size={24} />
                </Link>
              </li>

              <li>
                Theme
                <ProfileThemeToggle size="24px" />
              </li>

              <li>
                Logout <FiLogOut size={20} />
              </li>
            </ul>
          </div>
        </div>

      </div>
    </header>
  );
}
