# Code-only Linux egress-control probe. Not an analysis authorization.
import ctypes, ctypes.util, errno, os, sys, stat
assert sys.platform == 'linux'
lib=ctypes.CDLL('libseccomp.so.2',use_errno=True)
lib.seccomp_init.argtypes=[ctypes.c_uint32];lib.seccomp_init.restype=ctypes.c_void_p
lib.seccomp_syscall_resolve_name.argtypes=[ctypes.c_char_p];lib.seccomp_syscall_resolve_name.restype=ctypes.c_int
lib.seccomp_rule_add.argtypes=[ctypes.c_void_p,ctypes.c_uint32,ctypes.c_int,ctypes.c_uint];lib.seccomp_rule_add.restype=ctypes.c_int
lib.seccomp_load.argtypes=[ctypes.c_void_p];lib.seccomp_load.restype=ctypes.c_int
lib.seccomp_release.argtypes=[ctypes.c_void_p]
# No inherited network or nonstandard descriptors. stdio must not be sockets.
for fd in (0,1,2):
    assert not stat.S_ISSOCK(os.fstat(fd).st_mode)
os.closerange(3,65536)
ctx=lib.seccomp_init(0x7fff0000);assert ctx
names='socket socketpair connect bind listen accept accept4 sendto sendmsg sendmmsg recvfrom recvmsg recvmmsg shutdown getsockname getpeername setsockopt getsockopt io_uring_setup io_uring_enter io_uring_register bpf setns unshare pidfd_getfd'.split()
for name in names:
    nr=lib.seccomp_syscall_resolve_name(name.encode());assert nr>=0,name
    assert lib.seccomp_rule_add(ctx,0x00050000|errno.EPERM,nr,0)==0,name
assert lib.seccomp_load(ctx)==0
lib.seccomp_release(ctx)
# Only local, non-networked technical test. No runtime approval.
print('FILTER_LOADED',len(names),flush=True)
os.execve(sys.argv[1],sys.argv[1:],{'PATH':'/usr/bin:/bin','LANG':'C'})
