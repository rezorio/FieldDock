import React from 'react';
import MemberCard from './MemberCard';

const MemberSidebar = ({ members, myUserId, isOpen, setIsOpen, windowWidth }) => {
  return (
    <>
      <aside
        className={`
          fixed left-0 top-0 z-40 flex h-full w-[82%] max-w-xs flex-col border-r border-ink/10 bg-paper
          transition-transform duration-300 md:static md:z-10 md:w-72 md:max-w-none
          ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
      >
        <div className="flex items-center justify-between border-b border-ink/10 px-4 py-4">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-dust">Crew</h2>
          {windowWidth < 768 && (
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="px-2 py-1 text-sm font-medium text-ink"
              aria-label="Close crew list"
            >
              Close
            </button>
          )}
        </div>
        <div className="flex-1 overflow-y-auto px-4">
          {members.length === 0 && (
            <p className="py-6 text-sm text-dust">No one else on this day yet.</p>
          )}
          {members.map((m) => (
            <MemberCard key={m.socketId} member={m} isMe={m.userId === myUserId} />
          ))}
        </div>
      </aside>
      {isOpen && windowWidth < 768 && (
        <div
          className="fixed inset-0 z-30 bg-ink/40 md:hidden"
          onClick={() => setIsOpen(false)}
          aria-hidden
        />
      )}
    </>
  );
};

export default MemberSidebar;
