// The search field has the same limits in the game and the Worker. Only
// plain keywords or a public citation can get to the MCP search tool.
export function publicCaseTerms(value) {
  if(typeof value!=='string'||value.length>100)return null;
  const terms=value.trim().replace(/ +/g,' ');
  if(terms.length<2 || terms.split(' ').length>12 ||
     !/^[\p{L}\d][\p{L}\d .'’&,-]*$/u.test(terms) || !/\p{L}/u.test(terms) ||
     /\d{7}|(?:\d[ .-]?){9}/.test(terms))return null;
  return terms;
}

// Only suggest terms locally. A separate deliberate action submits the edited
// terms. Do not turn addresses or contact details into suggested search terms.
export function suggestCaseTerms(question) {
  if(/[@:/]|\d{7}|(?:\d[ .-]?){9}/.test(question))return '';
  const skip=/^(a|an|the|what|did|does|do|how|where|can|could|should|is|are|was|were|which|that|cases?|case|law|court|supreme|scotus|tell|find|show|give|you|me|my|i|about|on|of|under|in|for|say|held|hold|rule|ruling|decide|explain|please|precedent|opinions?)$/i;
  return (question.match(/[\p{L}\d][\p{L}\d.'’-]*/gu)||[]).filter(word=>!skip.test(word))
    .slice(0,12).join(' ').slice(0,100).trim();
}
