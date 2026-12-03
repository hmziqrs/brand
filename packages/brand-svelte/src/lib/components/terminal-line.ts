export type TerminalLineData =
	| ["cmd", string]
	| ["note", string]
	| ["step", string, string?]
	| ["ok", string]
	| ["kv", string, string];
