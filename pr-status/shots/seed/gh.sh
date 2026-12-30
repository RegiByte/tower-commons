#!/bin/sh
# A stand-in for `gh` in the sandbox, which has no GitHub. `gh repo view` names a made-up repo, or a repo it is given by
# that name, as GitHub does for one never renamed; `gh api graphql` answers each branch alias (`-f b<i>=<branch>`) with one made-up pull request, as GitHub shapes it, by the branch's
# name: none (no pull request), merged, closed, draft, failing (open, its checks failing, a review required), else open
# and approved. Its head is the branch's tip in the repo `repo view` names, so it is taken for the branch's, pushed or not.
# Each pull request alias (`-f po<j>=<owner> -f pr<j>=<repo> -F pn<j>=<n>`), a message's link, is answered by its number:
# 412 merged, 405 closed, 418 its checks running, 421 its checks failing, else open.
if [ "$1" = repo ]; then
  case $3 in
    */*/*) repo=${3#*/} ;;
    *) repo=example/lab ;;
  esac
  printf '{"nameWithOwner":"%s","url":"https://github.com/%s"}\n' "$repo" "$repo"
  exit 0
fi
out='{"data":{'
sep=''
for arg in "$@"; do
  case $arg in
    po[0-9]*=*) owner=${arg#*=}; continue ;;
    pr[0-9]*=*) repo=${arg#*=}; continue ;;
    pn[0-9]*=*)
      j=${arg%%=*}; alias=p${j#pn}; n=${arg#*=}
      state=OPEN checks='"SUCCESS"' title='Keep filters across reloads, old route kept'
      case $n in
        412) state=MERGED title='Search keeps its filters across reloads' ;;
        405) state=CLOSED checks=null title='Keep filters in the URL' ;;
        418) checks='"PENDING"' title='The export dialog remembers its last format' ;;
        421) checks='"FAILURE"' title='Export to CSV' ;;
      esac
      node='{"number":'$n',"state":"'$state'","isDraft":false,"url":"https://github.com/'$owner/$repo'/pull/'$n'","title":"'$title'","reviewDecision":null,"headRefOid":"0000000000000000000000000000000000000000","createdAt":"2026-01-05T10:00:00Z","headRepository":{"nameWithOwner":"'$owner/$repo'"},"commits":{"nodes":[{"commit":{"statusCheckRollup":{"state":'$checks'}}}]}}'
      [ "$checks" = null ] && node=$(printf '%s' "$node" | sed 's/{"state":null}/null/')
      out="$out$sep\"$alias\":{\"pullRequest\":$node}"
      sep=','
      continue ;;
    b[0-9]*=*) alias=${arg%%=*} branch=${arg#*=} ;;
    *) continue ;;
  esac
  review='"APPROVED"' checks='"SUCCESS"' draft=false
  case $branch in
    *none*) out="$out$sep\"$alias\":{\"pullRequests\":{\"nodes\":[]}}" sep=','; continue ;;
  esac
  case $branch in
    *merged*) state=MERGED ;;
    *closed*) state=CLOSED review=null ;;
    *draft*) state=OPEN draft=true review='"REVIEW_REQUIRED"' checks='"PENDING"' ;;
    *failing*) state=OPEN review='"REVIEW_REQUIRED"' checks='"FAILURE"' ;;
    *) state=OPEN ;;
  esac
  node='{"number":42,"state":"'$state'","isDraft":'$draft',"url":"https://github.com/example/lab/pull/42","title":"Faster search over the archive","reviewDecision":'$review',"headRefOid":"'$(git rev-parse "$branch")'","createdAt":"'$(date -u +%FT%TZ)'","headRepository":{"nameWithOwner":"example/lab"},"commits":{"nodes":[{"commit":{"statusCheckRollup":{"state":'$checks'}}}]}}'
  out="$out$sep\"$alias\":{\"pullRequests\":{\"nodes\":[$node]}}"
  sep=','
done
printf '%s}}\n' "$out"
