fetch-schema:
	curl -X POST https://test.moremost.jp/graphql \
	-H "Content-Type: application/json" \
	-u "moremost:moremore" \
	-d '{"query": "{ __schema { types { name kind fields { name type { name kind } } } } }"}' \
	> schema.json