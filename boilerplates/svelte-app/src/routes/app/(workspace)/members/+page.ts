import { readListParams } from '@hmziq/brand-core/app/list-params';

export function load({ url }) {
	return {
		list: readListParams(url.search, ['role', 'status'])
	};
}
