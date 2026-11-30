package eduupm.hsaas.blockchain;

import eduupm.hsaas.administration.AdminAccess;
import jakarta.servlet.http.*;
import org.springframework.web.bind.annotation.*;

/** Existing session/ADMIN/CSRF filters protect proof reads and explicit asynchronous recovery. */
@RestController
public class BlockchainProofController {
    private final BlockchainProofService service;
    public BlockchainProofController(BlockchainProofService service){this.service=service;}
    @GetMapping("/api/admin/blockchain-proofs/{id}")
    public BlockchainProofService.View read(@PathVariable String id,HttpServletRequest request,HttpServletResponse response) {
        return service.read(AdminAccess.proof(request,response),id);
    }
    @PostMapping("/api/admin/blockchain-proofs/{id}/{command:verify|retry}")
    public BlockchainProofService.View command(@PathVariable String id,@PathVariable String command,HttpServletRequest request,HttpServletResponse response) {
        return service.command(AdminAccess.proof(request,response),id,command);
    }
}
