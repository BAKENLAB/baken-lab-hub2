"""Work41: independent offline extraction check against pinned Work40 parser.
Use only on originals already authorized for this runtime. No authority, acquisition,
new source storage, or analysis. Results are held integrity diagnostics only.
"""
import hashlib, importlib.util, json, sys
from pathlib import Path
from types import MappingProxyType

BASE = Path(__file__).resolve().parent / 'producer'
PINS = MappingProxyType({
    'raw-card.py':'da0eaa1eb12c10a661f1ebca977d26fe1b26b130a18767ec953be6729c8b736a',
    'contract.py':'e89cde113de11ac6e177f6e759095c431b6e98732abd0b061f17536af14b3fbc',
})
sha = lambda b: hashlib.sha256(b).hexdigest()
def req(ok, reason):
    if not ok: raise ValueError(reason)
def strict_json(raw):
    def obj(pairs):
        d = {}
        for k,v in pairs:
            req(k not in d, 'DUPLICATE_JSON_MEMBER'); d[k]=v
        return d
    def nonfinite(_): raise ValueError('NONFINITE_JSON')
    return json.loads(raw.decode('utf-8', errors='strict'), object_pairs_hook=obj, parse_constant=nonfinite)
def canonical(x):
    # This is a separate Python diagnostic domain, NOT the Codex JSON.stringify digest.
    return json.dumps(x, ensure_ascii=False, sort_keys=True, separators=(',',':'), allow_nan=False).encode('utf-8')
def parser():
    # Pin both direct source dependencies. Installed Python/bs4/runtime trust is a separate hold.
    # Execute the checked bytes, not a cached module or a second filesystem read.
    sources={name:(BASE/name).read_bytes() for name in PINS}
    for name,b in sources.items(): req(sha(b)==PINS[name], 'PARSER_DEPENDENCY_PIN:'+name)
    import types
    contract=types.ModuleType('contract'); contract.__file__=str(BASE/'contract.py')
    prior=sys.modules.get('contract'); sys.modules['contract']=contract
    try:
        exec(compile(sources['contract.py'], contract.__file__, 'exec'), contract.__dict__)
        raw_parser=types.ModuleType('work41_raw_parser'); raw_parser.__file__=str(BASE/'raw-card.py')
        exec(compile(sources['raw-card.py'], raw_parser.__file__, 'exec'), raw_parser.__dict__)
    finally:
        if prior is None: sys.modules.pop('contract', None)
        else: sys.modules['contract']=prior
    return raw_parser.observe

def audit(raw,meta_bytes,claimed_bytes):
    req(type(raw) is bytes and 0 < len(raw) <= 8_000_000,'RAW_BYTES')
    req(type(meta_bytes) is bytes and type(claimed_bytes) is bytes,'JSON_BYTES')
    req(len(meta_bytes)<=100_000 and len(claimed_bytes)<=8_000_000,'JSON_BYTE_LIMIT')
    meta,claimed=strict_json(meta_bytes),strict_json(claimed_bytes)
    req(type(meta) is dict and type(claimed) is dict,'JSON_OBJECT')
    # Raw capture and authorization must be verified elsewhere; supplied hash is not source authenticity.
    req(sha(raw)==meta.get('rawSha256'),'RAW_HASH')
    actual=parser()(raw,meta)
    req(canonical(actual)==canonical(claimed),'REPARSED_OBSERVATION_MISMATCH')
    for k in ('formalAdmission','publicationAllowed','persistenceAllowed','rowIdentityObservationReady'):
        req(actual.get(k) is False,'NO_AUTHORITY')
    # No names, individual values, original bytes or extracted observation are printed.
    return {'schema':'WORK41_REPARSE_DIAGNOSTIC_1','rawSha256':sha(raw),
      'metadataPythonCanonicalSHA256':sha(canonical(meta)),
      'observationPythonCanonicalSHA256':sha(canonical(actual)),
      'rows':len(actual['rows']),'samePinnedParserOutput':True,
      'holds':['SAME_PARSER_NOT_INDEPENDENT_PROVIDER_AUTHENTICATION','PARSER_RUNTIME_AND_ENCODING_NOT_ATTESTED','DECLARED_ROSTER_AND_STATUS_NOT_CERTIFIED','PROFILE_ORIGINAL_AND_CORRECTION_HISTORY_REQUIRED','SOURCE_RIGHTS_AND_NORMAL_ADMISSION_REQUIRED'],
      'analysisAllowed':False,'formalAdmission':False,'publicationAllowed':False,'persistenceAllowed':False}
if __name__=='__main__':
    raw,meta,claimed=map(Path,sys.argv[1:]);print(json.dumps(audit(raw.read_bytes(),meta.read_bytes(),claimed.read_bytes()),ensure_ascii=False,indent=2))
