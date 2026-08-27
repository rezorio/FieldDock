import React from 'react';
import { isMemberStale, roleColor, roleLabel } from '../../utils/roles';

const MemberCard = ({ member, isMe }) => {
  const stale = isMemberStale(member);
  const accent = roleColor(member.role);

  return (
    <div className="border-b border-ink/10 py-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-semibold text-ink">
            {member.displayName}
            {isMe ? ' (you)' : ''}
          </p>
          <p className="mt-0.5 text-xs uppercase tracking-wide" style={{ color: accent }}>
            {roleLabel(member.role)}
            {member.role === 'truck' && member.truckLabel ? ` · ${member.truckLabel}` : ''}
          </p>
        </div>
        {stale && (
          <span className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-alert">
            GPS stale
          </span>
        )}
      </div>
      {!isMe && member.phone && (
        <a
          href={`tel:${member.phone}`}
          className="mt-2 inline-block text-sm font-medium text-canal underline"
          onClick={(e) => e.stopPropagation()}
        >
          Call
        </a>
      )}
    </div>
  );
};

export default MemberCard;
