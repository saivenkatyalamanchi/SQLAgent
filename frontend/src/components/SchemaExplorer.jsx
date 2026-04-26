import { useState } from 'react';
import { Table2, ChevronRight, Key, Link } from 'lucide-react';

export default function SchemaExplorer({ schema }) {
  const [expanded, setExpanded] = useState({});

  if (!schema || schema.length === 0) {
    return (
      <div style={{ padding: '16px', color: 'var(--text-muted)', fontSize: '0.82rem', textAlign: 'center' }}>
        No schema loaded
      </div>
    );
  }

  const toggleTable = (name) => {
    setExpanded(prev => ({ ...prev, [name]: !prev[name] }));
  };

  return (
    <div>
      {schema.map(table => (
        <div key={table.name} className="schema-table">
          <div className="schema-table-header" onClick={() => toggleTable(table.name)}>
            <Table2 size={16} />
            <span>{table.name}</span>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.68rem', marginLeft: '4px' }}>
              ({table.column_count})
            </span>
            <ChevronRight
              className={`chevron ${expanded[table.name] ? 'open' : ''}`}
              size={14}
            />
          </div>
          <div className={`schema-columns ${expanded[table.name] ? 'open' : ''}`}>
            {table.columns.map(col => (
              <div key={col.name} className="schema-column">
                <span className="schema-column-name">{col.name}</span>
                <span className="schema-column-type">{col.type}</span>
                {col.is_primary_key && (
                  <span className="schema-column-badge pk">PK</span>
                )}
                {col.foreign_key && (
                  <span className="schema-column-badge fk" title={`→ ${col.foreign_key.table}.${col.foreign_key.column}`}>
                    FK
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
